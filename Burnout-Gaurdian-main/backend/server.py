from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import json
import uuid
import math
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, Field
from typing import List, Optional
import anthropic as _anthropic

class UserMessage:
    def __init__(self, content):
        self.content = content

class LlmChat:
    def __init__(self, api_key, session_id=None, system_prompt=None):
        self.client = _anthropic.Anthropic(api_key=api_key)
        self.system_prompt = system_prompt or ''
        self.history = []
    
    def with_system(self, prompt):
        self.system_prompt = prompt
        return self
    
    async def send_message(self, message):
        if hasattr(message, 'content'):
            content = message.content
        else:
            content = str(message)
        response = self.client.messages.create(
            model='claude-sonnet-4-20250514',
            max_tokens=1000,
            system=self.system_prompt,
            messages=[{'role': 'user', 'content': content}]
        )
        return response.content[0].text


# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"
EMERGENT_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ─── Models ───────────────────────────────────────────

class RegisterInput(BaseModel):
    email: str
    password: str
    display_name: str = "User"

class LoginInput(BaseModel):
    email: str
    password: str

class CheckinInput(BaseModel):
    sleep_hours: float
    work_hours: float
    mood: int  # 1-5
    meetings: int
    caffeine: int
    voice_stress_score: float = 50.0

class CompleteQuestInput(BaseModel):
    quest_id: str

class TeamInput(BaseModel):
    name: str

class JoinTeamInput(BaseModel):
    team_id: str

class OtpSendInput(BaseModel):
    email: str

class OtpVerifyInput(BaseModel):
    email: str
    otp: str

class DiaryInput(BaseModel):
    content: str
    mood: int = 3
    tags: List[str] = []

class DiaryPinInput(BaseModel):
    pin: str

class DiaryPinSetup(BaseModel):
    pin: str
    hint_question: str = "What's your favorite color?"
    hint_answer: str = ""

class ScheduleTaskInput(BaseModel):
    title: str
    time: str = "09:00"
    duration: str = "1hr"
    priority: str = "MEDIUM"
    tag: str = "Work"

class OnboardingInput(BaseModel):
    complete: bool = True

# ─── Auth Helpers ─────────────────────────────────────

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(hours=24), "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ─── Risk Engine ──────────────────────────────────────

def compute_risk(sleep, work, mood, meetings, caffeine, voice_stress=50, sleep_debt=0):
    sleep_score = max(0, (8 - sleep) / 8 * 100)
    work_score = max(0, (work - 6) / 12 * 100)
    mood_score = (5 - mood) / 4 * 100
    meeting_score = min(100, meetings / 8 * 100)
    caffeine_score = min(100, caffeine / 5 * 100)
    debt_score = min(100, sleep_debt / 7 * 100)
    voice_score = min(100, max(0, voice_stress))

    risk_score = round(
        sleep_score * 0.25 +
        work_score * 0.20 +
        mood_score * 0.20 +
        meeting_score * 0.12 +
        caffeine_score * 0.08 +
        debt_score * 0.10 +
        voice_score * 0.05
    )
    risk_score = min(100, max(0, risk_score))

    level = "LOW" if risk_score < 40 else "MODERATE" if risk_score < 70 else "HIGH"

    contributions = [
        (sleep_score * 0.25, "Sleep Deficit"),
        (work_score * 0.20, "Overwork"),
        (mood_score * 0.20, "Low Mood"),
        (meeting_score * 0.12, "Meeting Overload"),
        (caffeine_score * 0.08, "Caffeine Dependency"),
        (debt_score * 0.10, "Sleep Debt Accumulation"),
        (voice_score * 0.05, "Stress Detected in Voice"),
    ]
    contributions.sort(key=lambda x: x[0], reverse=True)
    key_causes = [c[1] for c in contributions[:3] if c[0] > 0]

    return risk_score, level, key_causes

def compute_peak_flow(sleep, mood, work):
    base_hour = 10
    if sleep < 6:
        base_hour += 2
    if mood >= 4 and work < 8:
        base_hour = 9
    start = f"{base_hour:02d}:00"
    end = f"{base_hour + 2:02d}:00"
    confidence = "HIGH" if sleep >= 7 and mood >= 4 else "MEDIUM" if sleep >= 5 else "LOW"
    return {"start": start, "end": end, "confidence": confidence}

def compute_burnout_debt(checkins):
    total = 0
    for c in checkins:
        debt_per_day = max(0, (8 - c.get("sleep_hours", 8)) / 8)
        total += debt_per_day
    for c in checkins:
        if c.get("risk_level") == "LOW":
            total *= 0.85
    return min(7.0, round(total, 1))

def get_rank(xp):
    if xp >= 10000: return "ELITE"
    if xp >= 5000: return "FOCUSED"
    if xp >= 2500: return "STABLE"
    if xp >= 1000: return "RECOVERING"
    return "BURNED_OUT"

# ─── Claude AI Service ────────────────────────────────

async def call_claude(system_msg, user_msg):
    try:
        chat = LlmChat(
            api_key=EMERGENT_KEY,
            session_id=f"burnout-{uuid.uuid4()}",
            system_message=system_msg
        ).with_model("anthropic", "claude-sonnet-4-20250514")

        response = await chat.send_message(UserMessage(text=user_msg))
        return response
    except Exception as e:
        logger.error(f"Claude API error: {e}")
        return None

async def generate_action_plan_ai(risk_level, risk_score, key_causes, sleep, work, mood, meetings, caffeine):
    system_msg = "You are a burnout recovery coach AI. Generate concise, specific, actionable recovery plans. Respond ONLY in valid JSON. No markdown. No text outside JSON."
    user_msg = f"""Burnout risk: {risk_level} (score {risk_score}/100).
Causes: {', '.join(key_causes)}.
Sleep: {sleep}hrs, Work: {work}hrs, Mood: {mood}/5, Meetings: {meetings}, Caffeine: {caffeine} cups.
Return:
{{
  "workActions": [{{"id":"w1","text":"action text","xp":30}},{{"id":"w2","text":"action text","xp":25}}],
  "healthActions": [{{"id":"h1","text":"action text","xp":40}},{{"id":"h2","text":"action text","xp":35}}],
  "focusActions": [{{"id":"f1","text":"action text","xp":25}},{{"id":"f2","text":"action text","xp":20}}],
  "summary": "1 sentence summary",
  "explanation": "Your risk is... 2 sentences"
}}
Actions must address the causes directly. Be specific. XP values 20-60."""

    response = await call_claude(system_msg, user_msg)
    if response:
        try:
            cleaned = response.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.split("\n", 1)[1].rsplit("```", 1)[0]
            return json.loads(cleaned)
        except Exception as e:
            logger.error(f"Failed to parse action plan JSON: {e}")
    # Fallback plan
    return {
        "workActions": [
            {"id": "w1", "text": f"Reduce work by 1 hour today - you've been at {work}hrs", "xp": 30},
            {"id": "w2", "text": "Decline one non-critical meeting", "xp": 25}
        ],
        "healthActions": [
            {"id": "h1", "text": f"Sleep before 11 PM tonight - you only got {sleep}hrs", "xp": 40},
            {"id": "h2", "text": "Take a 20-min walk outside", "xp": 35}
        ],
        "focusActions": [
            {"id": "f1", "text": "Block 2hrs of focus time - no meetings", "xp": 25},
            {"id": "f2", "text": f"Limit caffeine to {max(0, caffeine-1)} cups", "xp": 20}
        ],
        "summary": f"Your burnout risk is {risk_level} at {risk_score}/100. Focus on recovery.",
        "explanation": f"Your risk is {risk_level} due to {', '.join(key_causes)}. Prioritize rest and reducing workload."
    }

async def generate_boss_ai(top_cause):
    system_msg = "You are a creative game designer. Respond ONLY in valid JSON."
    user_msg = f"""Top burnout cause: {top_cause}. Create a weekly burnout boss:
{{ "name": "creative name", "tagline": "dramatic one-liner", "weakness": "what defeats it", "emoji": "one emoji" }}
Be dramatic and creative."""

    response = await call_claude(system_msg, user_msg)
    if response:
        try:
            cleaned = response.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.split("\n", 1)[1].rsplit("```", 1)[0]
            return json.loads(cleaned)
        except Exception:
            pass
    boss_map = {
        "Sleep Deficit": {"name": "The Sleep Thief", "tagline": "Steals your rest, drains your power", "weakness": "8 hours of sleep", "emoji": "👹"},
        "Overwork": {"name": "The Grind Beast", "tagline": "It feeds on your exhaustion", "weakness": "Setting boundaries", "emoji": "🔥"},
        "Low Mood": {"name": "The Void Walker", "tagline": "Darkness follows where mood falls", "weakness": "Joy and connection", "emoji": "🌑"},
        "Meeting Overload": {"name": "The Calendar Hydra", "tagline": "Cut one meeting, two more appear", "weakness": "Saying no", "emoji": "🐉"},
        "Caffeine Dependency": {"name": "The Brew Wraith", "tagline": "One more cup... then one more", "weakness": "Water and rest", "emoji": "☕"},
    }
    return boss_map.get(top_cause, {"name": "The Burnout Phantom", "tagline": "It lurks in the shadows of overwork", "weakness": "Self-care", "emoji": "👻"})

async def explain_risk_ai(risk_score, key_causes):
    system_msg = "You are a burnout expert. Be concise and empathetic."
    user_msg = f"2 plain-English sentences. Risk: {risk_score}/100. Causes: {', '.join(key_causes)}. Start: 'Your risk is...'. Return: {{ \"explanation\": \"string\" }}"
    response = await call_claude(system_msg, user_msg)
    if response:
        try:
            cleaned = response.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.split("\n", 1)[1].rsplit("```", 1)[0]
            return json.loads(cleaned).get("explanation", "")
        except Exception:
            pass
    return f"Your risk is {'high' if risk_score >= 70 else 'moderate' if risk_score >= 40 else 'low'} at {risk_score}/100, primarily driven by {', '.join(key_causes)}. Take action on your recovery plan to bring this score down."

# ─── Auth Routes ──────────────────────────────────────

@api_router.post("/auth/register")
async def register(body: RegisterInput, response: Response):
    email = body.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed = hash_password(body.password)
    user_doc = {
        "email": email,
        "password_hash": hashed,
        "display_name": body.display_name,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "team_id": None
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)

    # Init game state
    await db.game_states.insert_one({
        "user_id": user_id,
        "resilience_rank": "BURNED_OUT",
        "rank_xp": 0,
        "current_streak": 0,
        "longest_streak": 0,
        "streak_shield_hp": 50,
        "total_quests_completed": 0,
        "badges": [],
        "current_boss": None,
        "boss_hp": 100,
        "boss_defeated": False,
        "last_checkin_date": None,
        "updated_at": datetime.now(timezone.utc).isoformat()
    })

    token = create_access_token(user_id, email)
    response.set_cookie(key="access_token", value=token, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
    return {"id": user_id, "email": email, "display_name": body.display_name, "token": token}

@api_router.post("/auth/login")
async def login(body: LoginInput, response: Response):
    email = body.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    user_id = str(user["_id"])
    token = create_access_token(user_id, email)
    response.set_cookie(key="access_token", value=token, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
    return {"id": user_id, "email": email, "display_name": user.get("display_name", "User"), "token": token}

@api_router.get("/auth/me")
async def get_me(user=Depends(get_current_user)):
    return {"id": user["_id"], "email": user["email"], "display_name": user.get("display_name", "User"), "team_id": user.get("team_id")}

# ─── Check-in Routes ─────────────────────────────────

@api_router.post("/checkin")
async def create_checkin(body: CheckinInput, user=Depends(get_current_user)):
    user_id = user["_id"]
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    # One per day enforcement
    existing = await db.checkins.find_one({"user_id": user_id, "date": today})
    if existing:
        raise HTTPException(status_code=400, detail="Already checked in today")

    # Compute burnout debt from last 7 days
    week_checkins = await db.checkins.find({"user_id": user_id}).sort("date", -1).limit(7).to_list(7)
    sleep_debt = compute_burnout_debt(week_checkins)

    risk_score, risk_level, key_causes = compute_risk(
        body.sleep_hours, body.work_hours, body.mood,
        body.meetings, body.caffeine, body.voice_stress_score, sleep_debt
    )

    peak_flow = compute_peak_flow(body.sleep_hours, body.mood, body.work_hours)

    checkin_doc = {
        "user_id": user_id,
        "date": today,
        "sleep_hours": body.sleep_hours,
        "work_hours": body.work_hours,
        "mood": body.mood,
        "meetings": body.meetings,
        "caffeine": body.caffeine,
        "voice_stress_score": body.voice_stress_score,
        "risk_score": risk_score,
        "risk_level": risk_level,
        "key_causes": key_causes,
        "peak_flow": peak_flow,
        "golden_hour_triggered": risk_score >= 70,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.checkins.insert_one(checkin_doc)

    # Update game state: streak + XP + shield
    game = await db.game_states.find_one({"user_id": user_id})
    if game:
        yesterday = (datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d")
        last_date = game.get("last_checkin_date")
        new_streak = (game.get("current_streak", 0) + 1) if last_date == yesterday else 1
        new_xp = game.get("rank_xp", 0) + 20  # +20 for checkin
        shield_hp = min(100, game.get("streak_shield_hp", 50) + 10)
        if last_date and last_date != yesterday and last_date != today:
            shield_hp = max(0, game.get("streak_shield_hp", 50) - 25)

        # Streak bonus
        if new_streak == 7:
            new_xp += 100

        longest = max(game.get("longest_streak", 0), new_streak)

        # Check badges
        badges = game.get("badges", [])
        badge_ids = {b["id"] for b in badges}

        if new_streak >= 7 and "iron_focus" not in badge_ids and new_streak >= 14:
            badges.append({"id": "iron_focus", "name": "Iron Focus", "description": "14-day check-in streak", "earned_at": today})
        if new_streak >= 7 and "golden_streak" not in badge_ids:
            badges.append({"id": "golden_streak", "name": "Golden Streak", "description": "7-day check-in streak", "earned_at": today})
        if risk_score < 50 and body.work_hours >= 10 and "survived_grind" not in badge_ids:
            badges.append({"id": "survived_grind", "name": "Survived the Grind", "description": "Low risk on 10+ hour workday", "earned_at": today})

        await db.game_states.update_one({"user_id": user_id}, {"$set": {
            "current_streak": new_streak,
            "longest_streak": longest,
            "rank_xp": new_xp,
            "resilience_rank": get_rank(new_xp),
            "streak_shield_hp": shield_hp,
            "last_checkin_date": today,
            "badges": badges,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }})

    # Update burnout debt
    all_week = await db.checkins.find({"user_id": user_id}).sort("date", -1).limit(7).to_list(7)
    debt_days = compute_burnout_debt(all_week)
    await db.burnout_debt.update_one(
        {"user_id": user_id},
        {"$set": {"debt_days": debt_days, "last_calculated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )

    return {
        "date": today,
        "risk_score": risk_score,
        "risk_level": risk_level,
        "key_causes": key_causes,
        "peak_flow": peak_flow,
        "golden_hour_triggered": risk_score >= 70,
        "sleep_debt": debt_days
    }

@api_router.get("/checkin/today")
async def get_today_checkin(user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    checkin = await db.checkins.find_one({"user_id": user["_id"], "date": today}, {"_id": 0})
    if not checkin:
        return {"checked_in": False}
    return {**checkin, "checked_in": True}

@api_router.get("/checkin/history")
async def get_checkin_history(user=Depends(get_current_user)):
    checkins = await db.checkins.find({"user_id": user["_id"]}, {"_id": 0}).sort("date", -1).limit(30).to_list(30)
    return checkins

@api_router.get("/checkin/week")
async def get_week_checkins(user=Depends(get_current_user)):
    checkins = await db.checkins.find({"user_id": user["_id"]}, {"_id": 0}).sort("date", -1).limit(7).to_list(7)
    return list(reversed(checkins))

# ─── Risk Routes ──────────────────────────────────────

@api_router.get("/risk/today")
async def get_risk_today(user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    checkin = await db.checkins.find_one({"user_id": user["_id"], "date": today}, {"_id": 0})
    if not checkin:
        return {"has_data": False}
    return {
        "has_data": True,
        "risk_score": checkin["risk_score"],
        "risk_level": checkin["risk_level"],
        "key_causes": checkin["key_causes"],
        "peak_flow": checkin.get("peak_flow"),
        "golden_hour_triggered": checkin.get("golden_hour_triggered", False)
    }

@api_router.get("/risk/weekly-trend")
async def get_weekly_trend(user=Depends(get_current_user)):
    checkins = await db.checkins.find({"user_id": user["_id"]}, {"_id": 0}).sort("date", -1).limit(7).to_list(7)
    return list(reversed(checkins))

@api_router.post("/risk/explain")
async def explain_risk(user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    checkin = await db.checkins.find_one({"user_id": user["_id"], "date": today}, {"_id": 0})
    if not checkin:
        raise HTTPException(status_code=404, detail="No check-in today")
    explanation = await explain_risk_ai(checkin["risk_score"], checkin["key_causes"])
    return {"explanation": explanation}

@api_router.post("/risk/weekly-insight")
async def weekly_insight(user=Depends(get_current_user)):
    checkins = await db.checkins.find({"user_id": user["_id"]}, {"_id": 0}).sort("date", -1).limit(7).to_list(7)
    if len(checkins) < 2:
        return {"insight": "Need at least 2 days of data for weekly insights.", "trend": "NEUTRAL", "top_risk": "N/A", "recommendation": "Keep checking in daily!"}

    scores = [c["risk_score"] for c in checkins]
    avg = sum(scores) / len(scores)
    trend = "IMPROVING" if scores[-1] < scores[0] else "WORSENING" if scores[-1] > scores[0] else "STABLE"

    # Find top risk cause across the week
    cause_counts = {}
    for c in checkins:
        for cause in c.get("key_causes", []):
            cause_counts[cause] = cause_counts.get(cause, 0) + 1
    top_risk = max(cause_counts, key=cause_counts.get) if cause_counts else "N/A"

    return {
        "trend": trend,
        "average_score": round(avg, 1),
        "top_risk": top_risk,
        "insight": f"Your average risk score this week is {round(avg, 1)}. The trend is {trend.lower()}.",
        "recommendation": f"Focus on addressing {top_risk} to lower your overall risk." if top_risk != "N/A" else "Keep checking in!"
    }

# ─── Action Plan Routes ──────────────────────────────

@api_router.post("/actionplan/generate")
async def generate_action_plan(user=Depends(get_current_user)):
    user_id = user["_id"]
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    checkin = await db.checkins.find_one({"user_id": user_id, "date": today}, {"_id": 0})
    if not checkin:
        raise HTTPException(status_code=404, detail="Check in first")

    plan = await generate_action_plan_ai(
        checkin["risk_level"], checkin["risk_score"], checkin["key_causes"],
        checkin["sleep_hours"], checkin["work_hours"], checkin["mood"],
        checkin["meetings"], checkin["caffeine"]
    )

    plan_id = str(uuid.uuid4())
    total_xp = sum(a["xp"] for a in plan["workActions"] + plan["healthActions"] + plan["focusActions"])

    for actions in [plan["workActions"], plan["healthActions"], plan["focusActions"]]:
        for a in actions:
            a["completed"] = False

    plan_doc = {
        "plan_id": plan_id,
        "user_id": user_id,
        "date": today,
        "work_actions": plan["workActions"],
        "health_actions": plan["healthActions"],
        "focus_actions": plan["focusActions"],
        "summary": plan.get("summary", ""),
        "explanation": plan.get("explanation", ""),
        "total_xp": total_xp,
        "earned_xp": 0,
        "generated_by": "claude",
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    await db.action_plans.update_one(
        {"user_id": user_id, "date": today},
        {"$set": plan_doc},
        upsert=True
    )

    return {**plan_doc, "plan_id": plan_id}

@api_router.get("/actionplan/today")
async def get_today_plan(user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    plan = await db.action_plans.find_one({"user_id": user["_id"], "date": today}, {"_id": 0})
    if not plan:
        return {"has_plan": False}
    return {**plan, "has_plan": True}

@api_router.patch("/actionplan/{plan_id}/complete")
async def complete_quest(plan_id: str, body: CompleteQuestInput, user=Depends(get_current_user)):
    user_id = user["_id"]
    plan = await db.action_plans.find_one({"plan_id": plan_id, "user_id": user_id})
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    quest_xp = 0
    for key in ["work_actions", "health_actions", "focus_actions"]:
        for action in plan.get(key, []):
            if action["id"] == body.quest_id and not action["completed"]:
                action["completed"] = True
                quest_xp = action["xp"]
                break

    if quest_xp == 0:
        raise HTTPException(status_code=400, detail="Quest not found or already completed")

    new_earned = plan.get("earned_xp", 0) + quest_xp
    await db.action_plans.update_one({"plan_id": plan_id}, {"$set": {
        "work_actions": plan["work_actions"],
        "health_actions": plan["health_actions"],
        "focus_actions": plan["focus_actions"],
        "earned_xp": new_earned
    }})

    # Update game state XP
    game = await db.game_states.find_one({"user_id": user_id})
    if game:
        new_xp = game.get("rank_xp", 0) + quest_xp
        quests_done = game.get("total_quests_completed", 0) + 1

        # Boss damage
        boss_hp = game.get("boss_hp", 100)
        boss_defeated = game.get("boss_defeated", False)
        boss = game.get("current_boss")
        if boss and not boss_defeated:
            boss_hp = max(0, boss_hp - 20)
            if boss_hp == 0:
                boss_defeated = True
                new_xp += 150  # Boss defeat bonus
                badges = game.get("badges", [])
                if not any(b["id"] == "boss_slayer" for b in badges):
                    badges.append({"id": "boss_slayer", "name": "Boss Slayer", "description": "Defeated your first boss", "earned_at": datetime.now(timezone.utc).strftime("%Y-%m-%d")})
                    await db.game_states.update_one({"user_id": user_id}, {"$set": {"badges": badges}})

        await db.game_states.update_one({"user_id": user_id}, {"$set": {
            "rank_xp": new_xp,
            "resilience_rank": get_rank(new_xp),
            "total_quests_completed": quests_done,
            "boss_hp": boss_hp,
            "boss_defeated": boss_defeated,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }})

    return {"quest_id": body.quest_id, "xp_earned": quest_xp, "total_earned": new_earned, "boss_hp": boss_hp if game else 100}

# ─── Game Routes ──────────────────────────────────────

@api_router.get("/game/state")
async def get_game_state(user=Depends(get_current_user)):
    game = await db.game_states.find_one({"user_id": user["_id"]}, {"_id": 0})
    if not game:
        return {"resilience_rank": "BURNED_OUT", "rank_xp": 0, "current_streak": 0, "longest_streak": 0,
                "streak_shield_hp": 50, "total_quests_completed": 0, "badges": [],
                "current_boss": None, "boss_hp": 100, "boss_defeated": False}
    return game

@api_router.get("/game/badges")
async def get_badges(user=Depends(get_current_user)):
    game = await db.game_states.find_one({"user_id": user["_id"]}, {"_id": 0})
    return game.get("badges", []) if game else []

@api_router.post("/game/boss/generate")
async def generate_boss(user=Depends(get_current_user)):
    user_id = user["_id"]
    checkins = await db.checkins.find({"user_id": user_id}, {"_id": 0}).sort("date", -1).limit(7).to_list(7)

    cause_counts = {}
    for c in checkins:
        for cause in c.get("key_causes", []):
            cause_counts[cause] = cause_counts.get(cause, 0) + 1
    top_cause = max(cause_counts, key=cause_counts.get) if cause_counts else "Overwork"

    boss = await generate_boss_ai(top_cause)
    boss["top_cause"] = top_cause

    await db.game_states.update_one({"user_id": user_id}, {"$set": {
        "current_boss": boss,
        "boss_hp": 100,
        "boss_defeated": False,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }})
    return boss

@api_router.patch("/game/boss/attack")
async def attack_boss(user=Depends(get_current_user)):
    user_id = user["_id"]
    game = await db.game_states.find_one({"user_id": user_id})
    if not game or not game.get("current_boss"):
        raise HTTPException(status_code=400, detail="No active boss")
    if game.get("boss_defeated"):
        raise HTTPException(status_code=400, detail="Boss already defeated")

    new_hp = max(0, game["boss_hp"] - 20)
    defeated = new_hp == 0
    xp_bonus = 150 if defeated else 0
    new_xp = game.get("rank_xp", 0) + xp_bonus

    updates = {"boss_hp": new_hp, "boss_defeated": defeated, "updated_at": datetime.now(timezone.utc).isoformat()}
    if defeated:
        updates["rank_xp"] = new_xp
        updates["resilience_rank"] = get_rank(new_xp)
    await db.game_states.update_one({"user_id": user_id}, {"$set": updates})

    return {"boss_hp": new_hp, "defeated": defeated, "xp_bonus": xp_bonus}

@api_router.get("/game/peak-flow")
async def get_peak_flow(user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    checkin = await db.checkins.find_one({"user_id": user["_id"], "date": today}, {"_id": 0})
    if not checkin:
        return {"start": "10:00", "end": "12:00", "confidence": "LOW"}
    return checkin.get("peak_flow", {"start": "10:00", "end": "12:00", "confidence": "MEDIUM"})

@api_router.get("/game/burnout-debt")
async def get_burnout_debt(user=Depends(get_current_user)):
    debt = await db.burnout_debt.find_one({"user_id": user["_id"]}, {"_id": 0})
    if not debt:
        return {"debt_days": 0}
    return {"debt_days": debt.get("debt_days", 0)}

# ─── Leaderboard Routes ──────────────────────────────

@api_router.get("/leaderboard/{team_id}")
async def get_leaderboard(team_id: str, user=Depends(get_current_user)):
    team = await db.teams.find_one({"team_id": team_id}, {"_id": 0})
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    entries = []
    for member_id in team.get("members", []):
        game = await db.game_states.find_one({"user_id": member_id}, {"_id": 0})
        u = await db.users.find_one({"_id": ObjectId(member_id)}, {"_id": 0, "password_hash": 0})
        if game and u:
            entries.append({
                "display_name": u.get("display_name", "User"),
                "resilience_rank": game.get("resilience_rank", "BURNED_OUT"),
                "rank_xp": game.get("rank_xp", 0),
                "current_streak": game.get("current_streak", 0),
                "quests_completed": game.get("total_quests_completed", 0)
            })
    entries.sort(key=lambda x: x["rank_xp"], reverse=True)
    return {"team_name": team["name"], "entries": entries}

@api_router.post("/leaderboard/create")
async def create_team(body: TeamInput, user=Depends(get_current_user)):
    team_id = str(uuid.uuid4())[:8]
    await db.teams.insert_one({
        "team_id": team_id,
        "name": body.name,
        "created_by": user["_id"],
        "members": [user["_id"]],
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": {"team_id": team_id}})
    return {"team_id": team_id, "name": body.name}

@api_router.post("/leaderboard/join")
async def join_team(body: JoinTeamInput, user=Depends(get_current_user)):
    team = await db.teams.find_one({"team_id": body.team_id})
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    if user["_id"] not in team.get("members", []):
        await db.teams.update_one({"team_id": body.team_id}, {"$push": {"members": user["_id"]}})
    await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": {"team_id": body.team_id}})
    return {"team_id": body.team_id, "name": team["name"]}

# ─── OTP Auth Routes (Mock) ───────────────────────────

@api_router.post("/auth/send-otp")
async def send_otp(body: OtpSendInput):
    email = body.email.lower().strip()
    otp = str(483721)  # Fixed demo OTP for hackathon
    await db.otps.update_one(
        {"email": email},
        {"$set": {"code": otp, "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat(), "used": False}},
        upsert=True
    )
    return {"success": True, "message": "OTP sent", "demo_otp": otp}

@api_router.post("/auth/verify-otp")
async def verify_otp(body: OtpVerifyInput, response: Response):
    email = body.email.lower().strip()
    record = await db.otps.find_one({"email": email, "code": body.otp, "used": False})
    if not record:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")
    await db.otps.update_one({"email": email}, {"$set": {"used": True}})
    user = await db.users.find_one({"email": email})
    if not user:
        result = await db.users.insert_one({
            "email": email, "password_hash": hash_password("otp-user-" + email),
            "display_name": email.split("@")[0].title(), "created_at": datetime.now(timezone.utc).isoformat(), "team_id": None
        })
        user_id = str(result.inserted_id)
        await db.game_states.insert_one({
            "user_id": user_id, "resilience_rank": "BURNED_OUT", "rank_xp": 0,
            "current_streak": 0, "longest_streak": 0, "streak_shield_hp": 50,
            "total_quests_completed": 0, "badges": [], "current_boss": None,
            "boss_hp": 100, "boss_defeated": False, "last_checkin_date": None,
            "updated_at": datetime.now(timezone.utc).isoformat()
        })
    else:
        user_id = str(user["_id"])
    token = create_access_token(user_id, email)
    response.set_cookie(key="access_token", value=token, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
    return {"id": user_id, "email": email, "display_name": email.split("@")[0].title(), "token": token}

# ─── Onboarding Routes ───────────────────────────────

@api_router.post("/onboarding/complete")
async def complete_onboarding(user=Depends(get_current_user)):
    await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": {"onboarding_complete": True}})
    return {"success": True}

@api_router.get("/onboarding/status")
async def onboarding_status(user=Depends(get_current_user)):
    u = await db.users.find_one({"_id": ObjectId(user["_id"])}, {"_id": 0, "onboarding_complete": 1})
    return {"complete": u.get("onboarding_complete", False) if u else False}

# ─── Diary Routes ─────────────────────────────────────

@api_router.post("/diary/setup-pin")
async def setup_diary_pin(body: DiaryPinSetup, user=Depends(get_current_user)):
    pin_hash = hash_password(body.pin)
    await db.diary_settings.update_one(
        {"user_id": user["_id"]},
        {"$set": {"pin_hash": pin_hash, "hint_question": body.hint_question, "hint_answer": body.hint_answer}},
        upsert=True
    )
    return {"success": True}

@api_router.post("/diary/verify-pin")
async def verify_diary_pin(body: DiaryPinInput, user=Depends(get_current_user)):
    settings = await db.diary_settings.find_one({"user_id": user["_id"]})
    if not settings:
        raise HTTPException(status_code=404, detail="PIN not set up")
    if not verify_password(body.pin, settings["pin_hash"]):
        raise HTTPException(status_code=401, detail="Invalid PIN")
    return {"success": True}

@api_router.get("/diary/has-pin")
async def has_diary_pin(user=Depends(get_current_user)):
    settings = await db.diary_settings.find_one({"user_id": user["_id"]})
    return {"has_pin": settings is not None, "hint_question": settings.get("hint_question", "") if settings else ""}

@api_router.post("/diary/entry")
async def save_diary_entry(body: DiaryInput, user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    await db.diary_entries.update_one(
        {"user_id": user["_id"], "date": today},
        {"$set": {
            "content": body.content, "mood": body.mood, "tags": body.tags,
            "word_count": len(body.content.split()),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }, "$setOnInsert": {"created_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    return {"success": True, "date": today}

@api_router.get("/diary/today")
async def get_diary_today(user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    entry = await db.diary_entries.find_one({"user_id": user["_id"], "date": today}, {"_id": 0})
    if not entry:
        return {"has_entry": False}
    return {**entry, "has_entry": True}

@api_router.get("/diary/entries")
async def get_diary_entries(user=Depends(get_current_user)):
    entries = await db.diary_entries.find({"user_id": user["_id"]}, {"_id": 0}).sort("date", -1).limit(30).to_list(30)
    return entries

# ─── Schedule Routes ──────────────────────────────────

@api_router.post("/schedule/task")
async def add_schedule_task(body: ScheduleTaskInput, user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    task_id = str(uuid.uuid4())[:8]
    task = {"id": task_id, "title": body.title, "time": body.time, "duration": body.duration,
            "priority": body.priority, "tag": body.tag, "done": False}
    await db.schedules.update_one(
        {"user_id": user["_id"], "date": today},
        {"$push": {"tasks": task}, "$setOnInsert": {"notes": "", "created_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    return {**task, "date": today}

@api_router.get("/schedule/{date}")
async def get_schedule(date: str, user=Depends(get_current_user)):
    schedule = await db.schedules.find_one({"user_id": user["_id"], "date": date}, {"_id": 0})
    if not schedule:
        return {"date": date, "tasks": [], "notes": ""}
    return schedule

@api_router.patch("/schedule/task/{task_id}/toggle")
async def toggle_task(task_id: str, user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    schedule = await db.schedules.find_one({"user_id": user["_id"], "date": today})
    if not schedule:
        raise HTTPException(status_code=404, detail="No schedule")
    tasks = schedule.get("tasks", [])
    for t in tasks:
        if t["id"] == task_id:
            t["done"] = not t["done"]
            break
    await db.schedules.update_one({"user_id": user["_id"], "date": today}, {"$set": {"tasks": tasks}})
    return {"success": True}

@api_router.delete("/schedule/task/{task_id}")
async def delete_task(task_id: str, user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    await db.schedules.update_one(
        {"user_id": user["_id"], "date": today},
        {"$pull": {"tasks": {"id": task_id}}}
    )
    return {"success": True}

@api_router.post("/schedule/suggest")
async def suggest_schedule(user=Depends(get_current_user)):
    user_id = user["_id"]
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    checkin = await db.checkins.find_one({"user_id": user_id, "date": today}, {"_id": 0})
    risk = checkin.get("risk_score", 50) if checkin else 50
    peak = checkin.get("peak_flow", {"start": "10:00", "end": "12:00"}) if checkin else {"start": "10:00", "end": "12:00"}
    meetings = checkin.get("meetings", 3) if checkin else 3

    system_msg = "You are a productivity coach. Respond ONLY in valid JSON array."
    user_msg = f"""Risk score: {risk}/100. Peak flow window: {peak['start']}-{peak['end']}. Meetings today: {meetings}.
Suggest an optimal daily schedule. Return JSON array:
[{{"time":"09:00","activity":"activity name","duration":"1hr","reason":"brief reason"}}]
Include 5-7 time blocks from 8AM to 6PM. Mix deep work, breaks, meetings, and recovery activities."""

    response = await call_claude(system_msg, user_msg)
    if response:
        try:
            cleaned = response.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.split("\n", 1)[1].rsplit("```", 1)[0]
            return {"suggestions": json.loads(cleaned)}
        except Exception:
            pass
    return {"suggestions": [
        {"time": "08:00", "activity": "Morning review & planning", "duration": "30min", "reason": "Start organized"},
        {"time": "09:00", "activity": "Deep work block", "duration": "2hr", "reason": "Peak cognitive hours"},
        {"time": "11:00", "activity": "Meeting block", "duration": "1hr", "reason": "Group collaboration"},
        {"time": "12:00", "activity": "Lunch & walk", "duration": "1hr", "reason": "Recovery break"},
        {"time": "13:00", "activity": "Light tasks & emails", "duration": "1hr", "reason": "Post-lunch low energy"},
        {"time": "14:00", "activity": "Focus session", "duration": "1.5hr", "reason": "Second productivity peak"},
        {"time": "16:00", "activity": "Wrap up & tomorrow planning", "duration": "30min", "reason": "End with clarity"},
    ]}

# ─── Week Comparison Routes ──────────────────────────

@api_router.get("/risk/week-comparison")
async def week_comparison(user=Depends(get_current_user)):
    checkins = await db.checkins.find({"user_id": user["_id"]}, {"_id": 0}).sort("date", -1).limit(14).to_list(14)
    this_week = checkins[:7]
    last_week = checkins[7:14]

    def week_stats(data):
        if not data:
            return {"avg_risk": 0, "total_xp": 0, "quests": 0, "streak": 0, "scores": []}
        scores = [d.get("risk_score", 0) for d in data]
        return {"avg_risk": round(sum(scores) / len(scores), 1), "scores": scores, "days": len(data)}

    tw = week_stats(this_week)
    lw = week_stats(last_week)
    delta = round(lw["avg_risk"] - tw["avg_risk"], 1) if lw["avg_risk"] > 0 else 0
    improvement = "BETTER" if delta > 0 else "WORSE" if delta < 0 else "SAME"

    return {
        "this_week": tw, "last_week": lw,
        "delta": delta, "improvement": improvement,
        "comparison": f"Your average risk {'dropped' if delta > 0 else 'rose'} by {abs(delta)} points compared to last week.",
        "advice": "Keep up your recovery habits!" if improvement == "BETTER" else "Focus on sleep and reducing workload."
    }

# ─── Mood Analysis Routes ────────────────────────────

@api_router.get("/mood/analysis")
async def mood_analysis(user=Depends(get_current_user)):
    checkins = await db.checkins.find({"user_id": user["_id"]}, {"_id": 0}).sort("date", -1).limit(14).to_list(14)
    diary_entries = await db.diary_entries.find({"user_id": user["_id"]}, {"_id": 0}).sort("date", -1).limit(14).to_list(14)

    diary_map = {d["date"]: d for d in diary_entries}
    daily_scores = []
    for c in reversed(checkins):
        diary = diary_map.get(c["date"])
        checkin_mood = c.get("mood", 3)
        voice = c.get("voice_stress_score", 50)
        diary_mood = diary.get("mood", 3) if diary else checkin_mood
        composite = round(checkin_mood / 5 * 35 + (1 - voice / 100) * 20 + diary_mood / 5 * 20 + 15 + 10)
        daily_scores.append({"date": c["date"], "composite": min(100, composite), "checkin_mood": checkin_mood, "voice": voice, "risk": c.get("risk_score", 0)})

    avg = round(sum(d["composite"] for d in daily_scores) / len(daily_scores), 1) if daily_scores else 0
    trend = "IMPROVING" if len(daily_scores) >= 2 and daily_scores[-1]["composite"] > daily_scores[0]["composite"] else "STABLE" if len(daily_scores) < 2 else "DECLINING"

    return {"daily_scores": daily_scores, "weekly_avg": avg, "trend": trend}

# ─── Integrations (Mock) ─────────────────────────────

@api_router.post("/integrations/google/connect")
async def mock_google_connect(user=Depends(get_current_user)):
    await db.integrations.update_one(
        {"user_id": user["_id"], "provider": "google"},
        {"$set": {"connected": True, "connected_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    return {"success": True, "provider": "google"}

@api_router.post("/integrations/notion/connect")
async def mock_notion_connect(user=Depends(get_current_user)):
    await db.integrations.update_one(
        {"user_id": user["_id"], "provider": "notion"},
        {"$set": {"connected": True, "connected_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    return {"success": True, "provider": "notion"}

@api_router.get("/integrations/status")
async def get_integrations(user=Depends(get_current_user)):
    integrations = await db.integrations.find({"user_id": user["_id"]}, {"_id": 0}).to_list(10)
    return {i["provider"]: {"connected": i["connected"], "connected_at": i.get("connected_at")} for i in integrations}

@api_router.get("/integrations/google/events")
async def get_mock_calendar_events(user=Depends(get_current_user)):
    return {"events": [
        {"title": "Morning Standup", "start": "09:00", "end": "09:30", "duration": 30},
        {"title": "Sprint Planning", "start": "10:00", "end": "11:00", "duration": 60},
        {"title": "Design Review", "start": "11:30", "end": "12:00", "duration": 30},
        {"title": "Lunch with Team", "start": "12:30", "end": "13:30", "duration": 60},
        {"title": "Client Call", "start": "14:00", "end": "15:00", "duration": 60},
        {"title": "1:1 with Manager", "start": "16:00", "end": "16:30", "duration": 30},
    ]}

@api_router.get("/integrations/notion/tasks")
async def get_mock_notion_tasks(user=Depends(get_current_user)):
    return {"tasks": [
        {"id": "n1", "title": "Finalize Q2 roadmap", "due": "2026-04-16", "priority": "HIGH", "status": "In Progress"},
        {"id": "n2", "title": "Write team retrospective", "due": "2026-04-17", "priority": "MEDIUM", "status": "Not Started"},
        {"id": "n3", "title": "Review design mockups", "due": "2026-04-16", "priority": "LOW", "status": "Not Started"},
        {"id": "n4", "title": "Update documentation", "due": "2026-04-18", "priority": "MEDIUM", "status": "In Progress"},
    ]}

@api_router.post("/integrations/{provider}/disconnect")
async def disconnect_integration(provider: str, user=Depends(get_current_user)):
    await db.integrations.delete_one({"user_id": user["_id"], "provider": provider})
    return {"success": True}

# ─── Seed Demo Data ──────────────────────────────────

async def seed_demo_data():
    demo_email = os.environ.get("DEMO_EMAIL", "demo@burnoutguardian.app")
    demo_password = os.environ.get("DEMO_PASSWORD", "HacktriX2025!")

    existing = await db.users.find_one({"email": demo_email})
    if existing:
        return

    hashed = hash_password(demo_password)
    result = await db.users.insert_one({
        "email": demo_email,
        "password_hash": hashed,
        "display_name": "Demo User",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "team_id": None
    })
    user_id = str(result.inserted_id)

    # 7-day worsening trend
    demo_data = [
        {"days_ago": 7, "sleep": 7, "work": 8,  "mood": 4, "meetings": 4,  "caffeine": 2},
        {"days_ago": 6, "sleep": 6, "work": 9,  "mood": 3, "meetings": 5,  "caffeine": 2},
        {"days_ago": 5, "sleep": 6, "work": 10, "mood": 3, "meetings": 6,  "caffeine": 3},
        {"days_ago": 4, "sleep": 5, "work": 11, "mood": 2, "meetings": 7,  "caffeine": 3},
        {"days_ago": 3, "sleep": 5, "work": 12, "mood": 2, "meetings": 8,  "caffeine": 4},
        {"days_ago": 2, "sleep": 4, "work": 13, "mood": 1, "meetings": 9,  "caffeine": 4},
        {"days_ago": 1, "sleep": 4, "work": 14, "mood": 1, "meetings": 10, "caffeine": 5},
    ]

    sleep_debt = 0
    for d in demo_data:
        date = (datetime.now(timezone.utc) - timedelta(days=d["days_ago"])).strftime("%Y-%m-%d")
        sleep_debt = compute_burnout_debt([{"sleep_hours": dd["sleep"], "risk_level": "HIGH"} for dd in demo_data[:demo_data.index(d)+1]])
        risk_score, risk_level, key_causes = compute_risk(
            d["sleep"], d["work"], d["mood"], d["meetings"], d["caffeine"], 50, sleep_debt
        )
        peak_flow = compute_peak_flow(d["sleep"], d["mood"], d["work"])
        await db.checkins.insert_one({
            "user_id": user_id, "date": date,
            "sleep_hours": d["sleep"], "work_hours": d["work"],
            "mood": d["mood"], "meetings": d["meetings"],
            "caffeine": d["caffeine"], "voice_stress_score": 50,
            "risk_score": risk_score, "risk_level": risk_level,
            "key_causes": key_causes, "peak_flow": peak_flow,
            "golden_hour_triggered": risk_score >= 70,
            "created_at": datetime.now(timezone.utc).isoformat()
        })

    # Game state
    await db.game_states.insert_one({
        "user_id": user_id,
        "resilience_rank": "RECOVERING",
        "rank_xp": 1840,
        "current_streak": 7,
        "longest_streak": 7,
        "streak_shield_hp": 70,
        "total_quests_completed": 12,
        "badges": [
            {"id": "survived_grind", "name": "Survived the Grind", "description": "Low risk on 10+ hour workday", "earned_at": (datetime.now(timezone.utc) - timedelta(days=3)).strftime("%Y-%m-%d")},
            {"id": "boss_slayer", "name": "Boss Slayer", "description": "Defeated your first boss", "earned_at": (datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d")}
        ],
        "current_boss": {"name": "The Grind Beast", "tagline": "It feeds on your exhaustion", "weakness": "Setting boundaries", "emoji": "🔥", "top_cause": "Overwork"},
        "boss_hp": 45,
        "boss_defeated": False,
        "last_checkin_date": (datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d"),
        "updated_at": datetime.now(timezone.utc).isoformat()
    })

    # Burnout debt
    await db.burnout_debt.insert_one({
        "user_id": user_id,
        "debt_days": 4.2,
        "last_calculated_at": datetime.now(timezone.utc).isoformat()
    })

    logger.info(f"Demo data seeded for {demo_email}")

# ─── Startup ─────────────────────────────────────────

@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.checkins.create_index([("user_id", 1), ("date", -1)])
    await db.game_states.create_index("user_id", unique=True)
    await db.action_plans.create_index([("user_id", 1), ("date", -1)])
    await db.burnout_debt.create_index("user_id", unique=True)
    await db.teams.create_index("team_id", unique=True)
    await seed_demo_data()

    # Write test credentials
    os.makedirs("/app/memory", exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write("# Test Credentials\n\n")
        f.write(f"## Demo User\n- Email: {os.environ.get('DEMO_EMAIL', 'demo@burnoutguardian.app')}\n")
        f.write(f"- Password: {os.environ.get('DEMO_PASSWORD', 'HacktriX2025!')}\n\n")
        f.write("## Auth Endpoints\n- POST /api/auth/register\n- POST /api/auth/login\n- GET /api/auth/me\n")
    logger.info("Startup complete")

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
