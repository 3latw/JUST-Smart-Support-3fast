"""Real-browser GP2 functional acceptance scenarios using synthetic accounts.

Requires Python 3.12, Node.js 24+, and Playwright + Chromium.
No real participants, real data, live Ollama inference, or production database.
"""
import argparse
from datetime import datetime, timedelta
import json
import os
import platform
import socket
import subprocess
import tempfile
import time
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
TITLES = ["طلب دعم التسجيل A", "طلب دعم التسجيل B", "طلب دعم التسجيل C"]
DESCRIPTIONS = [
    "مش قادر أسجل مادة بسبب الشعبة مسكرة",
    "ما بقدر أسجل المادة لأن الشعبة مغلقة",
    "كل الشعب فل ومش ملاقي سكشن مفتوح",
]
OTHER = "Financial support D"
OTHER_TEXT = "I paid my tuition fees twice, please refund the duplicate payment"
SHARED = "The registration issue has been reviewed. Please try to register again."
PASSWORD = "DemoPass123!"
NEW_PASSWORD = "SyntheticPass123!"


def run(args):
    output = Path(args.output).resolve()
    output.mkdir(parents=True, exist_ok=True)
    results = []
    errors = []
    observations = {}
    def case(case_id, scenario, fn):
        started = time.perf_counter()
        try:
            evidence = fn()
            result = {"id": case_id, "scenario": scenario, "status": "PASS",
                      "observed": evidence}
        except Exception as error:
            result = {"id": case_id, "scenario": scenario, "status": "FAIL",
                      "observed": str(error)}
            raise
        finally:
            if 'result' in locals():
                result["automated_seconds"] = round(time.perf_counter() - started, 3)
                results.append(result)
                print(json.dumps(result, ensure_ascii=False), flush=True)
        return evidence

    with tempfile.TemporaryDirectory(prefix="just-acceptance-") as temp:
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        base = f"http://127.0.0.1:{port}"
        # Do not inherit any real credentials or production database config.
        env = os.environ.copy()
        for key in ("DATABASE_URL", "ADMIN_EMAIL", "ADMIN_PASSWORD", "UNIVERSITY_DOMAIN",
                    "RESEND_API_KEY", "EMAIL_FROM", "OPENAI_API_KEY", "OPENAI_MODEL",
                    "OPENAI_CHAT_ENABLED", "COOKIE_SECURE"):
            env.pop(key, None)
        env.update(PORT=str(port), HOST="127.0.0.1", SQLITE_FILE=str(Path(temp)/"acceptance.sqlite"),
                   OLLAMA_MODEL="off", DEMO_MODE="true", NODE_ENV="test")
        with (Path(temp)/"server.log").open("w+") as log:
            server = subprocess.Popen(["node", "server/index.js"], cwd=ROOT, env=env,
                                      stdout=log, stderr=subprocess.STDOUT)
            try:
                for _ in range(100):
                    try:
                        with urlopen(base+"/api/config", timeout=1) as response:
                            config = json.load(response)
                        break
                    except Exception:
                        if server.poll() is not None:
                            log.seek(0)
                            raise RuntimeError(log.read())
                        time.sleep(.1)
                else:
                    raise RuntimeError("Test server did not become ready")
                assert config["demo"] and not config["ollamaEnabled"]
                assert config["model"]["name"] == "linear_svm"
                with sync_playwright() as playwright:
                    kwargs = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]}
                    if args.chromium:
                        kwargs["executable_path"] = args.chromium
                    browser = playwright.chromium.launch(**kwargs)
                    observations.update(browser=browser.version, platform=platform.platform(),
                                        node=subprocess.check_output(["node", "--version"], text=True).strip(),
                                        app_build=config["build"], tested_commit=args.commit,
                                        local_ollama_enabled=config["ollamaEnabled"],
                                        model=config["model"]["name"])

                    def new_page(name):
                        context = browser.new_context(viewport={"width":1440,"height":1000})
                        context.add_init_script("localStorage.setItem('lang','en')")
                        page = context.new_page()
                        page.on("pageerror", lambda error: errors.append(f"{name}: {error}"))
                        page.set_default_timeout(12000)
                        page.goto(base, wait_until="domcontentloaded")
                        expect(page.get_by_role("button", name="Sign in", exact=True)).to_be_visible()
                        return page

                    def api(page, path, status=200):
                        response = page.request.get(base+"/api"+path)
                        assert response.status == status, f"{path}: {response.status} != {status}"
                        return response.json()

                    def loaded(page):
                        expect(page.locator("#view:not([aria-busy])")).to_be_visible()

                    def nav(page, name):
                        page.locator(".nav").get_by_role("button", name=name, exact=True).click()
                        loaded(page)

                    def login(page, username, pw=PASSWORD):
                        page.locator('[name=identifier]').fill(username)
                        page.locator('[name=password]').fill(pw)
                        page.get_by_role("button", name="Sign in", exact=True).click()
                        loaded(page)
                        return api(page,"/me")["user"]

                    def register(page, name, email, uid):
                        page.get_by_role("button",name="Create an account",exact=True).click()
                        for key,value in {"name":name,"universityId":uid,"email":email,"password":NEW_PASSWORD}.items():
                            page.locator(f"[name={key}]").fill(value)
                        page.get_by_role("button",name="Create account",exact=True).click()
                        expect(page.locator("[name=code]")).to_be_visible()
                        assert page.locator("[name=code]").input_value(), "Demo verification code not populated"
                        page.get_by_role("button",name="Verify",exact=True).click()
                        expect(page.get_by_role("button",name="Sign in",exact=True)).to_be_visible()
                        return login(page,email,NEW_PASSWORD)

                    def snap(page, name):
                        page.screenshot(path=str(output/name), full_page=False)

                    def ticket(page,title,description,category,department,attachment=False):
                        nav(page,"New ticket")
                        form=page.locator("#view form")
                        form.locator("[name=title]").fill(title)
                        form.locator("[name=description]").fill(description)
                        # Wait for actual classifier suggestion before confirming.
                        expect(page.get_by_text("Suggested department:",exact=False)).to_be_visible()
                        assert form.locator("[name=category]").input_value()==category
                        form.locator("[name=categoryConfirmed]").check()
                        if attachment:
                            form.locator("[name=files]").set_input_files({
                                "name":"synthetic-note.txt","mimeType":"text/plain",
                                "buffer":b"Synthetic acceptance test attachment."
                            })
                        form.get_by_role("button",name="Continue",exact=True).click()
                        possible=page.get_by_role("button",name="Unresolved — prepare ticket")
                        heading=page.get_by_role("heading",name="Support tickets")
                        expect(heading.or_(possible.first)).to_be_visible()
                        if possible.count():
                            possible.first.click()
                            page.get_by_role("button",name="Submit ticket",exact=True).click()
                        expect(heading).to_be_visible()
                        expect(page.get_by_role("heading",name=title,exact=True)).to_be_visible()
                        found=[r for r in api(page,"/tickets") if r["title"]==title]
                        assert len(found)==1 and found[0]["department_id"]==department
                        assert found[0]["description"]==description
                        assert len(found[0]["attachments"])==int(attachment)
                        return found[0]["id"]

                    a,b,c,staff,admin=[new_page(label) for label in ("Student A","Student B","Student C","Registration staff","Admin")]
                    ids=[]
                    user_ids=[]
                    def student_a():
                        a.locator('[name=identifier]').fill("202600001")
                        a.locator('[name=password]').fill("IncorrectPass123!")
                        a.get_by_role("button",name="Sign in",exact=True).click()
                        expect(a.get_by_text("Check your university ID or email and password.")).to_be_visible()
                        u=login(a,"202600001")
                        assert u["role"]=="student"
                        user_ids.append(u["id"])
                        a.locator("#language").click()
                        expect(a.locator("html")).to_have_attribute("dir","rtl")
                        a.locator("#language").click()
                        loaded(a)
                        nav(a,"Assistant")
                        a.locator("[name=question]").fill("How do I log into e-learning?")
                        a.get_by_role("button",name="Send",exact=True).click()
                        expect(a.locator(".from-assistant p").last).to_be_visible()
                        expect(a.locator(".from-assistant a").first).to_be_visible()
                        answer=a.locator(".from-assistant p").first.inner_text()
                        assert len(answer)>20
                        snap(a,"UAT-01-assistant.png")
                        ids.append(ticket(a,TITLES[0],DESCRIPTIONS[0],"registration","registration",True))
                        return "Incorrect password rejected; correct student ID accepted; RTL toggle and source-linked assistant reply; SVM registration ticket and attachment created."
                    case("UAT-01","Student A: login, assistant and first ticket",student_a)

                    def student_b():
                        u=register(b,"Synthetic Student B","uat-b@example.test","202699991")
                        assert u["role"]=="student"
                        user_ids.append(u["id"])
                        ids.append(ticket(b,TITLES[1],DESCRIPTIONS[1],"registration","registration"))
                        assert api(b,"/ticket?id="+ids[0],404)["error"]
                        expect(b.get_by_role("heading",name=TITLES[0],exact=True)).to_have_count(0)
                        return "New account verified with demo code; own registration ticket visible; other student's ticket denied (HTTP 404)."
                    case("UAT-02","Student B: registration, ticket and ownership",student_b)

                    def student_c():
                        u=register(c,"Synthetic Student C","uat-c@example.test","202699992")
                        assert u["role"]=="student"
                        user_ids.append(u["id"])
                        ids.append(ticket(c,TITLES[2],DESCRIPTIONS[2],"registration","registration"))
                        observations["unrelated_ticket_id"]=ticket(c,OTHER,OTHER_TEXT,"financial","finance")
                        assert len(set(user_ids))==3
                        snap(c,"UAT-03-student-tickets.png")
                        return "Third independently verified account submitted a different wording of the registration issue and unrelated finance ticket; correctly assigned registration and finance."
                    case("UAT-03","Student C: third paraphrase and unrelated issue",student_c)

                    def employee():
                        u=login(staff,"registration@demo.test")
                        assert u["role"]=="staff" and u["department"]=="registration"
                        user_ids.append(u["id"])
                        nav(staff,"Tickets")
                        for title in TITLES: expect(staff.get_by_role("heading",name=title,exact=True)).to_be_visible()
                        expect(staff.get_by_role("heading",name=OTHER,exact=True)).to_have_count(0)
                        assert api(staff,"/ticket?id="+observations["unrelated_ticket_id"],404)["error"]
                        nav(staff,"Incidents")
                        group=staff.locator(".incident-suggestion")
                        expect(group).to_have_count(1)
                        for description in DESCRIPTIONS: expect(group.get_by_text(description,exact=True)).to_be_visible()
                        expect(group.get_by_text(OTHER_TEXT,exact=True)).to_have_count(0)
                        suggestions=api(staff,"/incidents/suggestions")
                        assert set(t["id"] for t in suggestions["groups"][0]["tickets"])==set(ids)
                        observations["incident_minimum_similarity"]=suggestions["groups"][0]["minScore"]
                        snap(staff,"UAT-04-three-matches.png")
                        group.locator("[name=title]").fill("Registration section capacity")
                        for checkbox in group.locator("[name=ticketIds]").all(): checkbox.check()
                        group.get_by_role("button",name="Link selected requests").click()
                        incident=staff.locator(".ticket").filter(has=staff.get_by_role("heading",name="Registration section capacity",exact=True))
                        expect(incident).to_be_visible()
                        expect(incident.locator(".incident-linked-list details")).to_have_count(3)
                        incident.locator("[name=message]").fill(SHARED)
                        incident.locator("[name=resolve]").check()
                        staff.once("dialog",lambda dialog:dialog.accept())
                        incident.get_by_role("button",name="Send one reply to all").click()
                        expect(incident.get_by_text("Resolved",exact=True)).to_be_visible()
                        snap(staff,"UAT-04-incident-resolved.png")
                        return "Staff sees only 3 in-scope tickets; full descriptions grouped; unrelated finance ticket denied; linked all three and sent one shared reply with closure."
                    case("UAT-04","Registration staff: scope, group, reply and resolve",employee)

                    def student_followup():
                        for page,tid,title in zip((a,b,c),ids,TITLES):
                            nav(page,"My tickets")
                            card=page.locator(".gp2-ticket").filter(has=page.get_by_role("heading",name=title,exact=True))
                            expect(card.get_by_text("Closed",exact=True)).to_be_visible()
                            card.locator("summary").first.click()
                            expect(card.get_by_text(SHARED,exact=True)).to_be_visible()
                            detail=api(page,"/ticket?id="+tid)
                            assert detail["status"]=="closed" and detail["first_response_at"] and any(r["message"]==SHARED for r in detail["replies"])
                            nav(page,"Notifications")
                            expect(page.locator(".notification").first).to_be_visible()
                            notes=api(page,"/notifications")
                            assert any("reply" in n["message"].lower() or "رد" in n["message"] for n in notes)
                        nav(a,"My tickets")
                        card=a.locator(".gp2-ticket").filter(has=a.get_by_role("heading",name=TITLES[0],exact=True))
                        card.locator("summary").first.click()
                        card.locator("[name=rating]").select_option("5")
                        card.get_by_role("button",name="Save rating",exact=True).click()
                        expect(card.locator("[name=rating]")).to_have_value("5")
                        # API read confirms actual persistence, not just selected input.
                        for _ in range(30):
                            if api(a,"/ticket?id="+ids[0])["rating"]==5: break
                            time.sleep(.1)
                        else: raise AssertionError("Rating not persisted")
                        snap(a,"UAT-05-student-reply.png")
                        card.locator("[name=reason]").fill("Issue still occurs; please review again.")
                        card.get_by_role("button",name="Reopen ticket").click()
                        expect(card.get_by_text("Open",exact=True)).to_be_visible()
                        assert api(a,"/ticket?id="+ids[0])["status"]=="open"
                        assert api(c,"/ticket?id="+observations["unrelated_ticket_id"])["status"]=="open"
                        return "All three student accounts received the same reply and closure notifications; rating persisted and owner reopened one; unrelated finance request remained open."
                    case("UAT-05","Student follow-up: replies, closure, rating and reopening",student_followup)

                    def administrator():
                        u=login(admin,"admin@demo.test")
                        assert u["role"]=="admin"
                        user_ids.append(u["id"])
                        assert len(set(user_ids))==5
                        nav(admin,"Overview")
                        stats=api(admin,"/analytics")
                        assert stats["total"]==4 and stats["resolved"]==2 and stats["duplicateTickets"]==3
                        expect(admin.get_by_text("Total requests",exact=True)).to_be_visible()
                        snap(admin,"UAT-06-admin-dashboard.png")
                        nav(admin,"Tickets")
                        for title in [*TITLES,OTHER]: expect(admin.get_by_role("heading",name=title,exact=True)).to_be_visible()
                        observations["admin_analytics"]={k:stats[k] for k in ("total","resolved","unresolved","duplicateTickets")}
                        a.set_viewport_size({"width":390,"height":844})
                        nav(a,"Home")
                        assert a.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1")
                        a.locator("#account-menu").click()
                        a.get_by_role("dialog").get_by_role("button",name="Sign out",exact=True).click()
                        expect(a.get_by_role("button",name="Sign in",exact=True)).to_be_visible()
                        api(a,"/tickets",401)
                        assert not errors, errors
                        return "Admin sees all four tickets; dashboard counts match actual state; responsive student view fits 390 px; logout invalidates access; no uncaught browser page errors."
                    case("UAT-06","Admin review, responsive layout and session logout",administrator)
                    def appointment():
                        nav(b,"Appointments")
                        b.locator("[name=department]").select_option("registration")
                        b.locator("[name=when]").fill((datetime.now()+timedelta(days=2)).strftime("%Y-%m-%dT%H:%M"))
                        b.locator("[name=note]").fill("Synthetic appointment request for registration support")
                        b.get_by_role("button",name="Request appointment").click()
                        expect(b.get_by_text("Synthetic appointment request for registration support",exact=True)).to_be_visible()
                        nav(staff,"Appointments")
                        card=staff.locator(".ticket").filter(has_text="Synthetic appointment request for registration support")
                        card.get_by_role("button",name="Approve",exact=True).click()
                        expect(card.get_by_text("Approved",exact=False)).to_be_visible()
                        nav(b,"Appointments")
                        expect(b.locator(".ticket").filter(has_text="Synthetic appointment request for registration support").get_by_text("Approved",exact=False)).to_be_visible()
                        assert api(b,"/appointments")[0]["status"]=="approved"
                        return "Student requested an appointment; the assigned Registration staff approved it; student UI and API showed approved status."
                    case("UAT-07","Student and staff: appointment approval",appointment)

                    def research():
                        nav(c,"Research example")
                        example="Synthetic research example: a course section is full and a different section is needed."
                        c.locator("[name=description]").fill(example)
                        c.locator("[name=category]").select_option("registration")
                        c.locator("[name=priority]").select_option("medium")
                        c.locator("[name=department]").select_option("registration")
                        c.locator("[name=language]").select_option("en")
                        c.locator("#view input[type=checkbox]").check()
                        c.get_by_role("button",name="Submit example for review").click()
                        expect(c.get_by_text("Example received for review. Thank you.")).to_be_visible()
                        nav(admin,"Research data")
                        expect(admin.get_by_role("heading",name="Registration · Pending")).to_be_visible()
                        assert admin.locator("[name=description]").input_value()==example
                        admin.locator("[name=groupId]").fill("uat-registration-full")
                        admin.get_by_role("button",name="Approve reviewed example").click()
                        expect(admin.get_by_role("heading",name="Registration · Approved")).to_be_visible()
                        with admin.expect_download() as download:
                            admin.get_by_role("button",name="Export approved examples as CSV").click()
                        assert download.value.suggested_filename=="student-examples.csv"
                        exported=api(admin,"/dataset/export")
                        assert len(exported["records"])==1 and example in exported["csv"]
                        snap(admin,"UAT-08-research-review.png")
                        return "Synthetic example submitted with explicit consent; admin reviewed, approved, assigned scenario group and downloaded CSV. No real student data collected."
                    case("UAT-08","Research contribution, review and CSV export",research)
                    assert not errors, errors
                    browser.close()
            finally:
                server.terminate()
                try: server.wait(timeout=10)
                except subprocess.TimeoutExpired: server.kill(); server.wait()
                (output/"server.log").write_text((Path(temp)/"server.log").read_text(),encoding="utf-8")
                result={"method":"Automated functional acceptance through real Chromium browser; no human participants",
                        "synthetic_accounts":5,"observations":observations,"cases":results,
                        "browser_page_errors":errors,"passed":sum(x["status"]=="PASS" for x in results),
                        "failed":sum(x["status"]=="FAIL" for x in results),
                        "limitations":["No real human usability study or satisfaction measurement.",
                                       "Local Ollama disabled; assistant tested with built-in sources and fallback.",
                                       "Demo verification only; no real email delivery.",
                                       "Automation durations are not measured human completion times."]}
                (output/"results.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--output",default=str(ROOT/"work"/"acceptance"))
    parser.add_argument("--chromium",help="Optional path to Chromium executable")
    parser.add_argument("--commit",default="working tree")
    run(parser.parse_args())
