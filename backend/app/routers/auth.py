"""Authentication & User Profile Router (supports Local JWT & Supabase Auth sync)."""
import uuid
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_db
from app.core.security import create_access_token, get_current_user, hash_password, verify_password
from app.dao.daos import AuditDAO
from app.schemas.models import LoginRequest, RegisterRequest
from app.services.seed_service import DEMO_ORG_ID, import_sample_into_org

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register")
def register(payload: RegisterRequest):
    db = get_db()
    existing = db.select_one("user_profiles", {"email": payload.email.lower()})
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")

    org_id = str(uuid.uuid4())
    slug = f"{payload.organization_name.lower().replace(' ', '-')[:24]}-{org_id[:6]}"
    org = db.insert(
        "organizations",
        {
            "id": org_id,
            "name": payload.organization_name,
            "slug": slug,
            "industry": payload.industry,
            "settings": {"brand_name": "ReportFlow", "timezone": "UTC"},
        },
    )

    user_id = str(uuid.uuid4())
    if db.mode == "supabase":
        try:
            assert db._supabase is not None
            auth_res = db._supabase.auth.admin.create_user(
                {
                    "email": payload.email.lower(),
                    "password": payload.password,
                    "email_confirm": True,
                }
            )
            user_id = str(auth_res.user.id)
        except Exception as exc:
            db.delete("organizations", {"id": org["id"]})
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Supabase registration failed: {exc}")

    user = db.insert(
        "user_profiles",
        {
            "id": user_id,
            "organization_id": org["id"],
            "full_name": payload.full_name,
            "email": payload.email.lower(),
            "password_hash": hash_password(payload.password),
            "role": "admin",
        },
    )

    # Load signature AI Academy demo dataset so new users don't land on an empty void
    import_sample_into_org("ai_academy", org["id"], user["id"], make_active=True)

    AuditDAO(db).log(
        organization_id=org["id"],
        action="user_registered",
        resource_type="user",
        resource_id=user["id"],
        user_id=user["id"],
        user_email=user["email"],
        level="success",
    )

    token = create_access_token({"sub": user["id"], "email": user["email"], "org": org["id"], "role": user["role"]})
    user.pop("password_hash", None)
    return {"access_token": token, "token_type": "bearer", "user": user, "organization": org}


@router.post("/login")
def login(payload: LoginRequest):
    db = get_db()
    email_lower = payload.email.lower()
    if db.mode == "supabase":
        try:
            assert db._supabase is not None
            db._supabase.auth.sign_in_with_password({"email": email_lower, "password": payload.password})
        except Exception:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
        user = db.select_one("user_profiles", {"email": email_lower})
        if not user:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User profile not found.")
    else:
        user = db.select_one("user_profiles", {"email": email_lower})
        if not user or not verify_password(payload.password, user.get("password_hash", "")):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    org = db.select_one("organizations", {"id": user["organization_id"]})
    token = create_access_token({"sub": user["id"], "email": user["email"], "org": user["organization_id"], "role": user["role"]})
    user.pop("password_hash", None)
    AuditDAO(db).log(
        organization_id=user["organization_id"],
        action="user_login",
        resource_type="user",
        resource_id=user["id"],
        user_id=user["id"],
        user_email=user["email"],
        level="info",
    )
    return {"access_token": token, "token_type": "bearer", "user": user, "organization": org}


@router.post("/demo")
def demo_login():
    """One-click demo workspace login for evaluation."""
    db = get_db()
    user = db.select_one("user_profiles", {"email": "demo@reportflow.app"})
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Demo account unavailable in current mode.")
    org = db.select_one("organizations", {"id": user["organization_id"]}) or db.select_one("organizations", {"id": DEMO_ORG_ID})
    token = create_access_token({"sub": user["id"], "email": user["email"], "org": user["organization_id"], "role": user["role"]})
    user.pop("password_hash", None)
    return {"access_token": token, "token_type": "bearer", "user": user, "organization": org}


@router.get("/me")
def me(user=Depends(get_current_user)):
    db = get_db()
    org = db.select_one("organizations", {"id": user["organization_id"]})
    return {"user": user, "organization": org}
