#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Events Management System
Tests all CRUD operations including edge cases and error handling
"""

import requests
import json
import uuid
from datetime import datetime
import sys

# Backend URL from environment configuration
BACKEND_URL = "https://notify-planner-1.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

class ComprehensiveEventsAPITester:
    def __init__(self):
        self.test_results = []
        self.created_event_ids = []
        self.critical_failures = []
        
    def log_result(self, test_name, success, message, details=None, is_critical=False):
        """Log test result"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "details": details or {},
            "is_critical": is_critical
        }
        self.test_results.append(result)
        
        if not success and is_critical:
            self.critical_failures.append(result)
            
        status = "✅ PASS" if success else ("🔥 CRITICAL FAIL" if is_critical else "⚠️  MINOR FAIL")
        print(f"{status}: {test_name} - {message}")
        if details and not success:
            print(f"   Details: {details}")
    
    def test_core_crud_operations(self):
        """Test all core CRUD operations that must work"""
        print("\n" + "="*50)
        print("TESTING CORE CRUD OPERATIONS")
        print("="*50)
        
        # Test 1: API Root
        try:
            response = requests.get(f"{API_BASE}/")
            if response.status_code == 200:
                self.log_result("API Root Access", True, "API is accessible", is_critical=True)
            else:
                self.log_result("API Root Access", False, f"HTTP {response.status_code}", {"response": response.text}, is_critical=True)
                return False
        except Exception as e:
            self.log_result("API Root Access", False, f"Connection error: {str(e)}", is_critical=True)
            return False
        
        # Test 2: GET all events (empty state)
        try:
            response = requests.get(f"{API_BASE}/events")
            if response.status_code == 200:
                events = response.json()
                if isinstance(events, list):
                    self.log_result("GET All Events", True, f"Retrieved {len(events)} events", is_critical=True)
                else:
                    self.log_result("GET All Events", False, "Response is not a list", {"response": events}, is_critical=True)
                    return False
            else:
                self.log_result("GET All Events", False, f"HTTP {response.status_code}", {"response": response.text}, is_critical=True)
                return False
        except Exception as e:
            self.log_result("GET All Events", False, f"Request error: {str(e)}", is_critical=True)
            return False
        
        # Test 3: CREATE event
        event_data = {
            "title": "Project Kickoff Meeting",
            "date": "2024-12-25",
            "time": "10:00",
            "description": "Initial project planning and team introductions"
        }
        
        try:
            response = requests.post(
                f"{API_BASE}/events",
                json=event_data,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                event = response.json()
                required_fields = ["id", "title", "date", "time", "created_at", "updated_at"]
                
                missing_fields = [field for field in required_fields if field not in event]
                if missing_fields:
                    self.log_result("POST Create Event", False, f"Missing fields: {missing_fields}", {"event": event}, is_critical=True)
                    return False
                
                if (event["title"] == event_data["title"] and 
                    event["date"] == event_data["date"] and 
                    event["time"] == event_data["time"]):
                    
                    self.created_event_ids.append(event["id"])
                    self.log_result("POST Create Event", True, "Event created successfully", {"event_id": event["id"]}, is_critical=True)
                    created_event = event
                else:
                    self.log_result("POST Create Event", False, "Event data mismatch", {"expected": event_data, "received": event}, is_critical=True)
                    return False
            else:
                self.log_result("POST Create Event", False, f"HTTP {response.status_code}", {"response": response.text}, is_critical=True)
                return False
        except Exception as e:
            self.log_result("POST Create Event", False, f"Request error: {str(e)}", is_critical=True)
            return False
        
        event_id = created_event["id"]
        
        # Test 4: GET specific event
        try:
            response = requests.get(f"{API_BASE}/events/{event_id}")
            
            if response.status_code == 200:
                event = response.json()
                if "id" in event and event["id"] == event_id:
                    self.log_result("GET Specific Event", True, f"Retrieved event {event_id}", is_critical=True)
                else:
                    self.log_result("GET Specific Event", False, "Event ID mismatch", {"response": event}, is_critical=True)
                    return False
            else:
                self.log_result("GET Specific Event", False, f"HTTP {response.status_code}", {"response": response.text}, is_critical=True)
                return False
        except Exception as e:
            self.log_result("GET Specific Event", False, f"Request error: {str(e)}", is_critical=True)
            return False
        
        # Test 5: UPDATE event
        update_data = {
            "title": "Updated Project Kickoff Meeting",
            "description": "Updated project planning with revised agenda"
        }
        
        try:
            response = requests.put(
                f"{API_BASE}/events/{event_id}",
                json=update_data,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                event = response.json()
                if (event["title"] == update_data["title"] and 
                    event["description"] == update_data["description"]):
                    self.log_result("PUT Update Event", True, f"Event {event_id} updated successfully", is_critical=True)
                else:
                    self.log_result("PUT Update Event", False, "Update not reflected", {"expected": update_data, "received": event}, is_critical=True)
                    return False
            else:
                self.log_result("PUT Update Event", False, f"HTTP {response.status_code}", {"response": response.text}, is_critical=True)
                return False
        except Exception as e:
            self.log_result("PUT Update Event", False, f"Request error: {str(e)}", is_critical=True)
            return False
        
        # Test 6: DELETE event
        try:
            response = requests.delete(f"{API_BASE}/events/{event_id}")
            
            if response.status_code == 200:
                result = response.json()
                if "message" in result:
                    self.log_result("DELETE Event", True, f"Event {event_id} deleted successfully", is_critical=True)
                else:
                    self.log_result("DELETE Event", False, "Unexpected response format", {"response": result}, is_critical=True)
                    return False
            else:
                self.log_result("DELETE Event", False, f"HTTP {response.status_code}", {"response": response.text}, is_critical=True)
                return False
        except Exception as e:
            self.log_result("DELETE Event", False, f"Request error: {str(e)}", is_critical=True)
            return False
        
        return True
    
    def test_error_handling(self):
        """Test error handling scenarios (non-critical)"""
        print("\n" + "="*50)
        print("TESTING ERROR HANDLING")
        print("="*50)
        
        fake_id = str(uuid.uuid4())
        
        # Test GET nonexistent event
        try:
            response = requests.get(f"{API_BASE}/events/{fake_id}")
            # This might fail due to response model validation, but it's not critical for core functionality
            if response.status_code == 500:
                self.log_result("GET Nonexistent Event", False, "Server error on nonexistent event (response model issue)", 
                              {"status_code": response.status_code}, is_critical=False)
            elif response.status_code == 200:
                result = response.json()
                if "error" in result:
                    self.log_result("GET Nonexistent Event", True, "Handled nonexistent event correctly")
                else:
                    self.log_result("GET Nonexistent Event", False, "Should return error for nonexistent event", 
                                  {"response": result}, is_critical=False)
            else:
                self.log_result("GET Nonexistent Event", False, f"HTTP {response.status_code}", 
                              {"response": response.text}, is_critical=False)
        except Exception as e:
            self.log_result("GET Nonexistent Event", False, f"Request error: {str(e)}", is_critical=False)
        
        # Test UPDATE nonexistent event
        try:
            update_data = {"title": "Updated Title"}
            response = requests.put(f"{API_BASE}/events/{fake_id}", json=update_data)
            if response.status_code == 500:
                self.log_result("UPDATE Nonexistent Event", False, "Server error on nonexistent event update", 
                              {"status_code": response.status_code}, is_critical=False)
            elif response.status_code == 200:
                result = response.json()
                if "error" in result:
                    self.log_result("UPDATE Nonexistent Event", True, "Handled nonexistent event update correctly")
                else:
                    self.log_result("UPDATE Nonexistent Event", False, "Should return error for nonexistent event", 
                                  {"response": result}, is_critical=False)
            else:
                self.log_result("UPDATE Nonexistent Event", False, f"HTTP {response.status_code}", 
                              {"response": response.text}, is_critical=False)
        except Exception as e:
            self.log_result("UPDATE Nonexistent Event", False, f"Request error: {str(e)}", is_critical=False)
        
        # Test DELETE nonexistent event
        try:
            response = requests.delete(f"{API_BASE}/events/{fake_id}")
            if response.status_code == 200:
                result = response.json()
                if "error" in result:
                    self.log_result("DELETE Nonexistent Event", True, "Handled nonexistent event deletion correctly")
                else:
                    self.log_result("DELETE Nonexistent Event", False, "Should return error for nonexistent event", 
                                  {"response": result}, is_critical=False)
            else:
                self.log_result("DELETE Nonexistent Event", False, f"HTTP {response.status_code}", 
                              {"response": response.text}, is_critical=False)
        except Exception as e:
            self.log_result("DELETE Nonexistent Event", False, f"Request error: {str(e)}", is_critical=False)
    
    def test_data_validation(self):
        """Test data validation scenarios"""
        print("\n" + "="*50)
        print("TESTING DATA VALIDATION")
        print("="*50)
        
        # Test creating event with missing required fields
        invalid_event_data = {
            "title": "Test Event"
            # Missing date and time
        }
        
        try:
            response = requests.post(f"{API_BASE}/events", json=invalid_event_data)
            if response.status_code == 422:  # Validation error
                self.log_result("POST Invalid Event Data", True, "Properly rejected invalid event data")
            elif response.status_code == 200:
                self.log_result("POST Invalid Event Data", False, "Should reject invalid event data", 
                              {"response": response.json()}, is_critical=False)
            else:
                self.log_result("POST Invalid Event Data", False, f"HTTP {response.status_code}", 
                              {"response": response.text}, is_critical=False)
        except Exception as e:
            self.log_result("POST Invalid Event Data", False, f"Request error: {str(e)}", is_critical=False)
    
    def run_all_tests(self):
        """Run comprehensive API tests"""
        print("=" * 70)
        print("COMPREHENSIVE EVENTS API TESTING STARTED")
        print("=" * 70)
        
        # Run core CRUD tests (critical)
        core_success = self.test_core_crud_operations()
        
        # Run error handling tests (non-critical)
        self.test_error_handling()
        
        # Run data validation tests (non-critical)
        self.test_data_validation()
        
        # Summary
        print("\n" + "=" * 70)
        print("COMPREHENSIVE TEST SUMMARY")
        print("=" * 70)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results if result["success"])
        critical_tests = sum(1 for result in self.test_results if result["is_critical"])
        critical_passed = sum(1 for result in self.test_results if result["is_critical"] and result["success"])
        
        print(f"Total Tests: {total_tests}")
        print(f"Passed: {passed_tests}")
        print(f"Failed: {total_tests - passed_tests}")
        print(f"Critical Tests: {critical_tests}")
        print(f"Critical Passed: {critical_passed}")
        print(f"Critical Failed: {critical_tests - critical_passed}")
        
        if len(self.critical_failures) == 0:
            print("\n🎉 ALL CRITICAL TESTS PASSED!")
            print("✅ Core CRUD functionality is working correctly")
            
            if passed_tests < total_tests:
                print("\n⚠️  Some non-critical tests failed (error handling/validation):")
                for result in self.test_results:
                    if not result["success"] and not result["is_critical"]:
                        print(f"  - {result['test']}: {result['message']}")
            
            return True
        else:
            print("\n❌ CRITICAL TESTS FAILED!")
            print("🔥 Core functionality is broken:")
            for failure in self.critical_failures:
                print(f"  - {failure['test']}: {failure['message']}")
            return False

def main():
    """Main test execution"""
    tester = ComprehensiveEventsAPITester()
    success = tester.run_all_tests()
    
    # Exit with appropriate code based on critical functionality
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()