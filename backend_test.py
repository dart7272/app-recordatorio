#!/usr/bin/env python3
"""
Backend API Testing for Events Management System
Tests all CRUD operations for the events API endpoints
"""

import requests
import json
import uuid
from datetime import datetime
import sys

# Backend URL from environment configuration
BACKEND_URL = "https://notify-planner-1.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

class EventsAPITester:
    def __init__(self):
        self.test_results = []
        self.created_event_ids = []
        
    def log_result(self, test_name, success, message, details=None):
        """Log test result"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "details": details or {}
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name} - {message}")
        if details and not success:
            print(f"   Details: {details}")
    
    def test_api_root(self):
        """Test API root endpoint"""
        try:
            response = requests.get(f"{API_BASE}/")
            if response.status_code == 200:
                data = response.json()
                if "message" in data:
                    self.log_result("API Root", True, "API root endpoint accessible")
                    return True
                else:
                    self.log_result("API Root", False, "Unexpected response format", {"response": data})
                    return False
            else:
                self.log_result("API Root", False, f"HTTP {response.status_code}", {"response": response.text})
                return False
        except Exception as e:
            self.log_result("API Root", False, f"Connection error: {str(e)}")
            return False
    
    def test_get_all_events_empty(self):
        """Test GET /api/events - should return empty array initially"""
        try:
            response = requests.get(f"{API_BASE}/events")
            if response.status_code == 200:
                events = response.json()
                if isinstance(events, list):
                    self.log_result("GET All Events (Empty)", True, f"Retrieved {len(events)} events")
                    return True
                else:
                    self.log_result("GET All Events (Empty)", False, "Response is not a list", {"response": events})
                    return False
            else:
                self.log_result("GET All Events (Empty)", False, f"HTTP {response.status_code}", {"response": response.text})
                return False
        except Exception as e:
            self.log_result("GET All Events (Empty)", False, f"Request error: {str(e)}")
            return False
    
    def test_create_event(self):
        """Test POST /api/events - Create a new event"""
        event_data = {
            "title": "Team Meeting",
            "date": "2024-12-20",
            "time": "14:30",
            "description": "Weekly team sync meeting"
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
                
                # Check if all required fields are present
                missing_fields = [field for field in required_fields if field not in event]
                if missing_fields:
                    self.log_result("POST Create Event", False, f"Missing fields: {missing_fields}", {"event": event})
                    return False
                
                # Validate field values
                if (event["title"] == event_data["title"] and 
                    event["date"] == event_data["date"] and 
                    event["time"] == event_data["time"] and
                    event["description"] == event_data["description"]):
                    
                    self.created_event_ids.append(event["id"])
                    self.log_result("POST Create Event", True, "Event created successfully", {"event_id": event["id"]})
                    return event
                else:
                    self.log_result("POST Create Event", False, "Event data mismatch", {"expected": event_data, "received": event})
                    return False
            else:
                self.log_result("POST Create Event", False, f"HTTP {response.status_code}", {"response": response.text})
                return False
        except Exception as e:
            self.log_result("POST Create Event", False, f"Request error: {str(e)}")
            return False
    
    def test_get_specific_event(self, event_id):
        """Test GET /api/events/{event_id} - Get specific event"""
        try:
            response = requests.get(f"{API_BASE}/events/{event_id}")
            
            if response.status_code == 200:
                event = response.json()
                if "id" in event and event["id"] == event_id:
                    self.log_result("GET Specific Event", True, f"Retrieved event {event_id}")
                    return event
                else:
                    self.log_result("GET Specific Event", False, "Event ID mismatch or missing", {"response": event})
                    return False
            else:
                self.log_result("GET Specific Event", False, f"HTTP {response.status_code}", {"response": response.text})
                return False
        except Exception as e:
            self.log_result("GET Specific Event", False, f"Request error: {str(e)}")
            return False
    
    def test_update_event(self, event_id):
        """Test PUT /api/events/{event_id} - Update event"""
        update_data = {
            "title": "Updated Team Meeting",
            "description": "Updated weekly team sync meeting with new agenda"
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
                    self.log_result("PUT Update Event", True, f"Event {event_id} updated successfully")
                    return event
                else:
                    self.log_result("PUT Update Event", False, "Update data not reflected", {"expected": update_data, "received": event})
                    return False
            else:
                self.log_result("PUT Update Event", False, f"HTTP {response.status_code}", {"response": response.text})
                return False
        except Exception as e:
            self.log_result("PUT Update Event", False, f"Request error: {str(e)}")
            return False
    
    def test_get_all_events_with_data(self):
        """Test GET /api/events - should return events after creation"""
        try:
            response = requests.get(f"{API_BASE}/events")
            if response.status_code == 200:
                events = response.json()
                if isinstance(events, list) and len(events) > 0:
                    self.log_result("GET All Events (With Data)", True, f"Retrieved {len(events)} events")
                    return events
                else:
                    self.log_result("GET All Events (With Data)", False, "No events found or invalid format", {"response": events})
                    return False
            else:
                self.log_result("GET All Events (With Data)", False, f"HTTP {response.status_code}", {"response": response.text})
                return False
        except Exception as e:
            self.log_result("GET All Events (With Data)", False, f"Request error: {str(e)}")
            return False
    
    def test_delete_event(self, event_id):
        """Test DELETE /api/events/{event_id} - Delete event"""
        try:
            response = requests.delete(f"{API_BASE}/events/{event_id}")
            
            if response.status_code == 200:
                result = response.json()
                if "message" in result:
                    self.log_result("DELETE Event", True, f"Event {event_id} deleted successfully")
                    return True
                else:
                    self.log_result("DELETE Event", False, "Unexpected response format", {"response": result})
                    return False
            else:
                self.log_result("DELETE Event", False, f"HTTP {response.status_code}", {"response": response.text})
                return False
        except Exception as e:
            self.log_result("DELETE Event", False, f"Request error: {str(e)}")
            return False
    
    def test_get_nonexistent_event(self):
        """Test GET /api/events/{nonexistent_id} - Should handle not found"""
        fake_id = str(uuid.uuid4())
        try:
            response = requests.get(f"{API_BASE}/events/{fake_id}")
            
            # The API returns 200 with error message instead of 404
            if response.status_code == 200:
                result = response.json()
                if "error" in result:
                    self.log_result("GET Nonexistent Event", True, "Properly handled nonexistent event")
                    return True
                else:
                    self.log_result("GET Nonexistent Event", False, "Should return error for nonexistent event", {"response": result})
                    return False
            else:
                self.log_result("GET Nonexistent Event", False, f"HTTP {response.status_code}", {"response": response.text})
                return False
        except Exception as e:
            self.log_result("GET Nonexistent Event", False, f"Request error: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all API tests in sequence"""
        print("=" * 60)
        print("EVENTS API TESTING STARTED")
        print("=" * 60)
        
        # Test 1: API Root
        if not self.test_api_root():
            print("❌ API not accessible. Stopping tests.")
            return False
        
        # Test 2: Get all events (empty)
        self.test_get_all_events_empty()
        
        # Test 3: Create event
        created_event = self.test_create_event()
        if not created_event:
            print("❌ Cannot create events. Stopping CRUD tests.")
            return False
        
        event_id = created_event["id"]
        
        # Test 4: Get specific event
        self.test_get_specific_event(event_id)
        
        # Test 5: Update event
        self.test_update_event(event_id)
        
        # Test 6: Get all events (with data)
        self.test_get_all_events_with_data()
        
        # Test 7: Test nonexistent event
        self.test_get_nonexistent_event()
        
        # Test 8: Delete event
        self.test_delete_event(event_id)
        
        # Summary
        print("\n" + "=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result["success"])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        
        if passed == total:
            print("🎉 ALL TESTS PASSED!")
            return True
        else:
            print("❌ SOME TESTS FAILED")
            print("\nFailed Tests:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"  - {result['test']}: {result['message']}")
            return False

def main():
    """Main test execution"""
    tester = EventsAPITester()
    success = tester.run_all_tests()
    
    # Exit with appropriate code
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()