#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class BurnoutGuardianAPITester:
    def __init__(self, base_url="https://voice-fingerprint.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                self.failed_tests.append(f"{name}: Expected {expected_status}, got {response.status_code}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append(f"{name}: {str(e)}")
            return False, {}

    def test_demo_login(self):
        """Test login with demo credentials"""
        success, response = self.run_test(
            "Demo Login",
            "POST",
            "api/auth/login",
            200,
            data={"email": "demo@burnoutguardian.app", "password": "HacktriX2025!"}
        )
        if success and 'token' in response:
            self.token = response['token']
            print(f"   Token received: {self.token[:20]}...")
            return True
        return False

    def test_auth_me(self):
        """Test getting current user info"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "api/auth/me",
            200
        )
        return success and response.get('email') == 'demo@burnoutguardian.app'

    def test_game_state(self):
        """Test getting game state"""
        success, response = self.run_test(
            "Get Game State",
            "GET",
            "api/game/state",
            200
        )
        if success:
            print(f"   Rank: {response.get('resilience_rank')}, XP: {response.get('rank_xp')}, Streak: {response.get('current_streak')}")
        return success

    def test_today_checkin(self):
        """Test getting today's check-in"""
        success, response = self.run_test(
            "Get Today's Check-in",
            "GET",
            "api/checkin/today",
            200
        )
        if success:
            print(f"   Checked in: {response.get('checked_in')}")
        return success

    def test_burnout_debt(self):
        """Test getting burnout debt"""
        success, response = self.run_test(
            "Get Burnout Debt",
            "GET",
            "api/game/burnout-debt",
            200
        )
        if success:
            print(f"   Debt days: {response.get('debt_days')}")
        return success

    def test_peak_flow(self):
        """Test getting peak flow"""
        success, response = self.run_test(
            "Get Peak Flow",
            "GET",
            "api/game/peak-flow",
            200
        )
        if success:
            print(f"   Peak flow: {response.get('start')}-{response.get('end')}")
        return success

    def test_risk_today(self):
        """Test getting today's risk"""
        success, response = self.run_test(
            "Get Today's Risk",
            "GET",
            "api/risk/today",
            200
        )
        if success:
            print(f"   Has data: {response.get('has_data')}, Risk score: {response.get('risk_score')}")
        return success

    def test_action_plan_today(self):
        """Test getting today's action plan"""
        success, response = self.run_test(
            "Get Today's Action Plan",
            "GET",
            "api/actionplan/today",
            200
        )
        if success:
            print(f"   Has plan: {response.get('has_plan')}")
        return success

    def test_weekly_trend(self):
        """Test getting weekly trend"""
        success, response = self.run_test(
            "Get Weekly Trend",
            "GET",
            "api/risk/weekly-trend",
            200
        )
        if success:
            print(f"   Data points: {len(response) if isinstance(response, list) else 0}")
        return success

    def test_checkin_history(self):
        """Test getting check-in history"""
        success, response = self.run_test(
            "Get Check-in History",
            "GET",
            "api/checkin/history",
            200
        )
        if success:
            print(f"   History entries: {len(response) if isinstance(response, list) else 0}")
        return success

    def test_badges(self):
        """Test getting badges"""
        success, response = self.run_test(
            "Get Badges",
            "GET",
            "api/game/badges",
            200
        )
        if success:
            print(f"   Badges: {len(response) if isinstance(response, list) else 0}")
        return success

    def test_generate_action_plan(self):
        """Test generating action plan (requires check-in)"""
        success, response = self.run_test(
            "Generate Action Plan",
            "POST",
            "api/actionplan/generate",
            201
        )
        if success:
            print(f"   Plan ID: {response.get('plan_id')}")
            return response.get('plan_id')
        return None

    def test_boss_generate(self):
        """Test generating boss"""
        success, response = self.run_test(
            "Generate Boss",
            "POST",
            "api/game/boss/generate",
            200
        )
        if success:
            print(f"   Boss: {response.get('name')} - {response.get('tagline')}")
        return success

    def test_new_user_registration(self):
        """Test registering a new user"""
        test_email = f"test_{datetime.now().strftime('%H%M%S')}@test.com"
        success, response = self.run_test(
            "Register New User",
            "POST",
            "api/auth/register",
            200,
            data={
                "email": test_email,
                "password": "TestPass123!",
                "display_name": "Test User"
            }
        )
        if success:
            print(f"   New user ID: {response.get('id')}")
        return success

def main():
    print("🔥 Burnout Guardian API Testing Suite")
    print("=" * 50)
    
    tester = BurnoutGuardianAPITester()
    
    # Test authentication first
    print("\n📋 AUTHENTICATION TESTS")
    if not tester.test_demo_login():
        print("❌ Demo login failed - stopping critical tests")
        print(f"\n📊 Results: {tester.tests_passed}/{tester.tests_run} tests passed")
        return 1
    
    tester.test_auth_me()
    
    # Test core dashboard data
    print("\n📋 DASHBOARD DATA TESTS")
    tester.test_game_state()
    tester.test_today_checkin()
    tester.test_burnout_debt()
    tester.test_peak_flow()
    tester.test_risk_today()
    
    # Test action plan and history
    print("\n📋 FEATURE TESTS")
    tester.test_action_plan_today()
    tester.test_weekly_trend()
    tester.test_checkin_history()
    tester.test_badges()
    
    # Test AI features (may fail if no check-in today)
    print("\n📋 AI INTEGRATION TESTS")
    plan_id = tester.test_generate_action_plan()
    tester.test_boss_generate()
    
    # Test registration
    print("\n📋 REGISTRATION TESTS")
    tester.test_new_user_registration()
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.failed_tests:
        print("\n❌ Failed Tests:")
        for failure in tester.failed_tests:
            print(f"   - {failure}")
    
    success_rate = (tester.tests_passed / tester.tests_run) * 100 if tester.tests_run > 0 else 0
    print(f"📈 Success Rate: {success_rate:.1f}%")
    
    return 0 if success_rate >= 80 else 1

if __name__ == "__main__":
    sys.exit(main())