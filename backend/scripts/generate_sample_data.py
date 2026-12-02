"""
Generate realistic synthetic CSV datasets across 5 organizational sectors:
1. Education / AI Academy (40 students - Signature Demo)
2. Sales Performance (60 transactions)
3. Finance Ledger (48 monthly department entries)
4. Inventory Operations (45 SKUs)
5. Operations SLA (50 operational service tickets)
"""
import csv
import os
import random

random.seed(42)

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "sample_data"))
os.makedirs(BASE_DIR, exist_ok=True)


def generate_ai_academy_students():
    students = [
        ("STU-1001", "Aarav Sharma", "Cohort-A (Spring)", "Applied GenAI", 96, 91, 93, 95, 90, 98, 92, 89, 88, 91, 6.5),
        ("STU-1002", "Priya Nair", "Cohort-A (Spring)", "Data Engineering", 94, 88, 90, 89, 92, 95, 89, 86, 85, 88, 5.2),
        ("STU-1003", "Rohan Deshmukh", "Cohort-A (Spring)", "ML Systems", 89, 84, 86, 88, 84, 90, 85, 80, 79, 82, 4.1),
        ("STU-1004", "Ananya Iyer", "Cohort-A (Spring)", "Applied GenAI", 98, 94, 95, 96, 94, 100, 96, 93, 92, 95, 7.8),
        ("STU-1005", "Vikram Malhotra", "Cohort-A (Spring)", "ML Systems", 72, 64, 68, 70, 65, 75, 66, 62, 60, 65, -3.5),
        ("STU-1006", "Sneha Kulkarni", "Cohort-A (Spring)", "Data Engineering", 91, 86, 88, 87, 89, 92, 87, 84, 86, 85, 4.8),
        ("STU-1007", "Karthik Reddy", "Cohort-A (Spring)", "Applied GenAI", 61, 55, 58, 60, 54, 65, 57, 52, 55, 54, -6.2),
        ("STU-1008", "Meera Joshi", "Cohort-A (Spring)", "Full-Stack AI", 95, 90, 91, 92, 89, 96, 93, 91, 90, 92, 6.0),
        ("STU-1009", "Siddharth Verma", "Cohort-A (Spring)", "ML Systems", 85, 79, 82, 84, 79, 85, 81, 76, 74, 78, 3.2),
        ("STU-1010", "Divya Menon", "Cohort-A (Spring)", "Data Engineering", 92, 87, 85, 83, 88, 94, 88, 85, 87, 86, 5.4),
        ("STU-1011", "Arjun Kapoor", "Cohort-A (Spring)", "Full-Stack AI", 78, 73, 76, 78, 72, 80, 75, 72, 70, 74, 1.8),
        ("STU-1012", "Neha Gupta", "Cohort-A (Spring)", "Applied GenAI", 88, 83, 84, 85, 82, 90, 84, 82, 85, 83, 4.0),
        ("STU-1013", "Rahul Chatterjee", "Cohort-A (Spring)", "ML Systems", 54, 49, 52, 55, 48, 58, 50, 48, 52, 50, -8.4),
        ("STU-1014", "Pooja Bansal", "Cohort-A (Spring)", "Data Engineering", 90, 85, 87, 86, 88, 92, 86, 83, 84, 85, 4.5),
        ("STU-1015", "Aditya Rao", "Cohort-A (Spring)", "Full-Stack AI", 83, 77, 80, 82, 77, 84, 79, 75, 76, 78, 2.9),
        ("STU-1016", "Kavya Subramanian", "Cohort-A (Spring)", "Applied GenAI", 97, 92, 94, 93, 95, 98, 94, 90, 91, 93, 6.8),
        ("STU-1017", "Manish Tiwari", "Cohort-A (Spring)", "ML Systems", 68, 62, 65, 68, 61, 70, 63, 58, 60, 61, -2.1),
        ("STU-1018", "Riya Sengupta", "Cohort-A (Spring)", "Full-Stack AI", 93, 89, 88, 90, 86, 95, 90, 88, 91, 89, 5.7),
        ("STU-1019", "Nikhil Jain", "Cohort-A (Spring)", "Data Engineering", 80, 75, 77, 75, 79, 82, 76, 73, 72, 74, 2.4),
        ("STU-1020", "Ishita Roy", "Cohort-A (Spring)", "Applied GenAI", 86, 82, 83, 84, 81, 88, 84, 81, 83, 82, 3.9),
        ("STU-1021", "Devansh Patel", "Cohort-B (Summer)", "Applied GenAI", 91, 87, 89, 91, 86, 93, 88, 85, 84, 86, 5.1),
        ("STU-1022", "Tanvi Kulkarni", "Cohort-B (Summer)", "Full-Stack AI", 95, 91, 90, 92, 88, 96, 92, 90, 92, 91, 6.2),
        ("STU-1023", "Harshvardhan Singh", "Cohort-B (Summer)", "ML Systems", 58, 53, 56, 58, 52, 62, 54, 51, 53, 52, -7.1),
        ("STU-1024", "Shreya Bhattacharya", "Cohort-B (Summer)", "Data Engineering", 89, 84, 86, 85, 87, 91, 85, 82, 83, 84, 4.3),
        ("STU-1025", "Pranav Hegde", "Cohort-B (Summer)", "Applied GenAI", 84, 79, 81, 83, 78, 86, 80, 77, 76, 79, 3.1),
        ("STU-1026", "Aditi Saxena", "Cohort-B (Summer)", "Full-Stack AI", 93, 88, 87, 89, 85, 94, 89, 87, 89, 88, 5.5),
        ("STU-1027", "Varun Krishnan", "Cohort-B (Summer)", "ML Systems", 76, 71, 74, 76, 71, 78, 72, 68, 67, 70, 0.8),
        ("STU-1028", "Nandini Pillai", "Cohort-B (Summer)", "Data Engineering", 96, 92, 93, 91, 95, 98, 93, 89, 90, 92, 7.0),
        ("STU-1029", "Kunal Deshpande", "Cohort-B (Summer)", "Applied GenAI", 65, 59, 63, 66, 58, 68, 61, 57, 59, 60, -4.0),
        ("STU-1030", "Sanya Mirza", "Cohort-B (Summer)", "Full-Stack AI", 87, 82, 83, 84, 81, 89, 84, 83, 85, 84, 4.2),
        ("STU-1031", "Rishabh Mishra", "Cohort-B (Summer)", "ML Systems", 82, 76, 79, 81, 76, 83, 78, 74, 73, 76, 2.5),
        ("STU-1032", "Bhavna Choudhary", "Cohort-B (Summer)", "Data Engineering", 90, 86, 85, 84, 87, 92, 87, 84, 85, 86, 4.9),
        ("STU-1033", "Yashwant Kumar", "Cohort-B (Summer)", "Applied GenAI", 48, 44, 47, 50, 44, 52, 46, 45, 48, 46, -9.8),
        ("STU-1034", "Kritika Agarwal", "Cohort-B (Summer)", "Full-Stack AI", 94, 89, 91, 93, 89, 96, 91, 88, 90, 90, 6.1),
        ("STU-1035", "Omkar Shinde", "Cohort-B (Summer)", "ML Systems", 79, 74, 76, 78, 73, 81, 75, 71, 70, 73, 1.5),
        ("STU-1036", "Pallavi Bose", "Cohort-B (Summer)", "Data Engineering", 88, 83, 84, 82, 86, 90, 85, 82, 84, 83, 4.4),
        ("STU-1037", "Gaurav Arora", "Cohort-B (Summer)", "Applied GenAI", 74, 69, 72, 75, 68, 76, 70, 67, 69, 68, -0.9),
        ("STU-1038", "Tanya Srivastava", "Cohort-B (Summer)", "Full-Stack AI", 92, 87, 88, 89, 86, 94, 89, 86, 88, 87, 5.3),
        ("STU-1039", "Saurabh Pandey", "Cohort-B (Summer)", "ML Systems", 69, 64, 67, 70, 63, 72, 65, 61, 62, 64, -1.8),
        ("STU-1040", "Lavanya Venkatesh", "Cohort-B (Summer)", "Applied GenAI", 97, 93, 94, 95, 93, 99, 95, 92, 93, 94, 7.4),
    ]

    path = os.path.join(BASE_DIR, "ai_academy_students.csv")
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([
            "student_id", "full_name", "email", "cohort", "track",
            "attendance_pct", "assessment_avg", "technical_skill_score",
            "python_score", "sql_ml_score", "assignment_completion_pct",
            "project_score", "initiative_score", "communication_score",
            "participation_score", "improvement_delta",
            "internship_readiness_score", "readiness_tier", "risk_status",
            "trainer_feedback"
        ])
        for s in students:
            (sid, name, cohort, track, att, assess, tech, py, sqlml,
             assign, proj, init_s, comm, part, delta) = s
            email = name.lower().replace(" ", ".") + "@aiacademy.edu"
            readiness = round(
                0.20 * att + 0.20 * assess + 0.20 * tech + 0.15 * proj +
                0.10 * assign + 0.05 * init_s + 0.05 * comm + 0.05 * part,
                1
            )
            if readiness >= 85 and att >= 85:
                tier = "Internship Ready"
                risk = "On Track"
                fb = "Consistently high technical rigor, strong capstone execution, and proactive peer collaboration."
            elif readiness >= 74 and att >= 75:
                tier = "Developing - Near Ready"
                risk = "On Track"
                fb = "Solid conceptual foundation; focus on optimizing SQL/ML edge cases and sprint communication."
            elif readiness >= 63:
                tier = "Needs Targeted Support"
                risk = "Watchlist"
                fb = "Moderate progress with uneven assessment scores; weekly mentor check-in recommended."
            else:
                tier = "Intervention Required"
                risk = "At Risk"
                fb = "Critical drop in attendance and lab completion; requires immediate 1-on-1 remediation plan."

            writer.writerow([
                sid, name, email, cohort, track,
                att, assess, tech, py, sqlml, assign,
                proj, init_s, comm, part, delta,
                readiness, tier, risk, fb
            ])
    print(f"Generated {path} (40 students)")


def generate_sales_performance():
    regions = ["North America", "Europe", "Asia Pacific", "Latin America"]
    reps = ["Elena Rostova", "Marcus Vance", "Priya Sharma", "Liam O'Connor", "Kenji Sato", "Sofia Martinez"]
    products = ["ReportFlow Enterprise", "Analytics Pro Suite", "AI Insights Add-on", "DataSync Connector"]
    months = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]
    stages = ["Closed Won", "Closed Won", "Closed Won", "Negotiation", "Closed Lost"]

    path = os.path.join(BASE_DIR, "sales_performance.csv")
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([
            "deal_id", "month", "region", "sales_rep", "product",
            "units_sold", "unit_price_usd", "revenue_usd", "discount_pct",
            "profit_margin_pct", "deal_stage", "customer_segment"
        ])
        for i in range(1, 61):
            month = months[(i - 1) % len(months)]
            region = regions[i % len(regions)]
            rep = reps[i % len(reps)]
            prod = products[i % len(products)]
            units = random.randint(4, 48)
            base_price = {"ReportFlow Enterprise": 1200, "Analytics Pro Suite": 750, "AI Insights Add-on": 450, "DataSync Connector": 300}[prod]
            disc = random.choice([0, 5, 10, 15, 22])
            if i in (19, 44):
                disc = 38  # anomaly discount spike
            rev = round(units * base_price * (1 - disc / 100.0), 2)
            margin = round(max(18.0, 68.0 - disc * 0.9 + random.uniform(-4, 4)), 1)
            stage = stages[i % len(stages)]
            seg = random.choice(["Enterprise", "Mid-Market", "SMB"])
            writer.writerow([f"DEAL-{2000+i}", month, region, rep, prod, units, base_price, rev, disc, margin, stage, seg])
    print(f"Generated {path} (60 rows)")


def generate_finance_ledger():
    depts = ["Engineering", "Sales & Marketing", "Operations", "Customer Success", "G&A", "R&D AI Lab"]
    months = ["2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]
    path = os.path.join(BASE_DIR, "finance_ledger.csv")
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([
            "entry_id", "month", "department", "cost_center",
            "budget_usd", "actual_spend_usd", "variance_usd",
            "variance_pct", "revenue_attributed_usd", "approval_status"
        ])
        idx = 1
        for m in months:
            for d in depts:
                budget = {"Engineering": 125000, "Sales & Marketing": 95000, "Operations": 68000, "Customer Success": 52000, "G&A": 44000, "R&D AI Lab": 78000}[d]
                factor = random.uniform(0.88, 1.12)
                if m == "2026-10" and d == "Sales & Marketing":
                    factor = 1.39  # Q4 campaign overspend anomaly
                actual = round(budget * factor, 2)
                var = round(actual - budget, 2)
                var_pct = round((var / budget) * 100, 2)
                rev_attr = round(actual * (2.8 if d == "Sales & Marketing" else 1.4 if d == "Engineering" else 0.9), 2)
                status = "Flagged Overbudget" if var_pct > 15 else "Approved"
                writer.writerow([f"FIN-{3000+idx}", m, d, f"CC-{100+depts.index(d)*10}", budget, actual, var, var_pct, rev_attr, status])
                idx += 1
    print(f"Generated {path} (48 rows)")


def generate_inventory_operations():
    warehouses = ["WH-East (Newark)", "WH-Central (Dallas)", "WH-West (Reno)"]
    categories = ["Compute Hardware", "Networking", "Storage Arrays", "IoT Sensors", "Power Units"]
    suppliers = ["Apex Semiconductors", "Nordic Logistics", "Vertex Components", "Delta Micro"]
    path = os.path.join(BASE_DIR, "inventory_operations.csv")
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([
            "sku_id", "item_name", "category", "warehouse", "supplier",
            "stock_on_hand", "reorder_point", "monthly_demand",
            "unit_cost_usd", "lead_time_days", "defect_rate_pct", "stock_status"
        ])
        for i in range(1, 46):
            cat = categories[i % len(categories)]
            wh = warehouses[i % len(warehouses)]
            sup = suppliers[i % len(suppliers)]
            reorder = random.randint(25, 80)
            demand = random.randint(20, 110)
            stock = random.randint(8, 220)
            if i in (4, 15, 29, 38):
                stock = random.randint(2, 12)  # critical stockout risk
            cost = round(random.uniform(45, 890), 2)
            lead = random.randint(3, 21)
            defect = round(random.uniform(0.2, 3.8), 2)
            status = "Critical Low" if stock < reorder * 0.5 else ("Reorder Needed" if stock <= reorder else "Healthy")
            writer.writerow([
                f"SKU-{4000+i}", f"{cat.split()[0]} Module v{i%5+1}.{i%3}",
                cat, wh, sup, stock, reorder, demand, cost, lead, defect, status
            ])
    print(f"Generated {path} (45 rows)")


def generate_operations_sla():
    teams = ["Tier-1 Support", "Cloud Infra", "Data Pipeline Ops", "Security Desk"]
    priorities = ["Critical", "High", "Medium", "Low"]
    regions = ["US-East", "EU-West", "APAC-South"]
    path = os.path.join(BASE_DIR, "operations_sla.csv")
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([
            "ticket_id", "date", "team", "priority", "region",
            "response_time_mins", "resolution_hours", "sla_target_hours",
            "sla_met", "csat_score", "escalated"
        ])
        for i in range(1, 51):
            day = f"2026-11-{(i % 28) + 1:02d}"
            team = teams[i % len(teams)]
            prio = priorities[i % len(priorities)]
            reg = regions[i % len(regions)]
            target = {"Critical": 4, "High": 8, "Medium": 24, "Low": 48}[prio]
            resp = random.randint(5, 95)
            res = round(random.uniform(1.0, target * 1.25), 1)
            if i in (12, 27, 41):
                res = round(target * 2.4, 1)  # severe SLA breach anomaly
            met = "Yes" if res <= target else "No"
            csat = round(random.uniform(3.9, 5.0) if met == "Yes" else random.uniform(2.1, 3.6), 1)
            esc = "Yes" if (met == "No" or prio == "Critical") else "No"
            writer.writerow([f"OPS-{5000+i}", day, team, prio, reg, resp, res, target, met, csat, esc])
    print(f"Generated {path} (50 rows)")


if __name__ == "__main__":
    generate_ai_academy_students()
    generate_sales_performance()
    generate_finance_ledger()
    generate_inventory_operations()
    generate_operations_sla()
