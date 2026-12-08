"""Thread-safe in-memory TTL cache for fast dashboard, dataset listing, and ML responses."""
import threading
import time
from typing import Any, Callable, Optional, Tuple


class OrgTTLCache:
    def __init__(self, ttl_seconds: int = 30):
        self._ttl = ttl_seconds
        self._lock = threading.RLock()
        self._store: dict[Tuple[str, str, str], Tuple[float, Any]] = {}

    def get(self, org_id: str, namespace: str, key: str = "") -> Optional[Any]:
        now = time.monotonic()
        with self._lock:
            entry = self._store.get((org_id, namespace, key))
            if not entry:
                return None
            expires_at, val = entry
            if now > expires_at:
                self._store.pop((org_id, namespace, key), None)
                return None
            return val

    def set(self, org_id: str, namespace: str, key: str, value: Any, ttl_seconds: Optional[int] = None) -> None:
        exp = time.monotonic() + (ttl_seconds if ttl_seconds is not None else self._ttl)
        with self._lock:
            if len(self._store) > 512:
                # Simple bounded eviction of expired or oldest entries
                now = time.monotonic()
                expired = [k for k, (e, _) in self._store.items() if now > e]
                for k in expired:
                    self._store.pop(k, None)
                if len(self._store) > 512:
                    self._store.clear()
            self._store[(org_id, namespace, key)] = (exp, value)

    def get_or_compute(
        self,
        org_id: str,
        namespace: str,
        key: str,
        compute_fn: Callable[[], Any],
        ttl_seconds: Optional[int] = None,
    ) -> Any:
        cached = self.get(org_id, namespace, key)
        if cached is not None:
            return cached
        val = compute_fn()
        self.set(org_id, namespace, key, val, ttl_seconds=ttl_seconds)
        return val

    def invalidate_org(self, org_id: str) -> None:
        with self._lock:
            keys = [k for k in self._store if k[0] == org_id]
            for k in keys:
                self._store.pop(k, None)


_app_cache = OrgTTLCache(ttl_seconds=45)


def get_app_cache() -> OrgTTLCache:
    return _app_cache
