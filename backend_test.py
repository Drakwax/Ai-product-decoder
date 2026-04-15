import requests
import sys
import base64
import io
from datetime import datetime

class AIContentPlatformTester:
    def __init__(self, base_url="https://ai-product-launcher.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.created_items = []

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'} if not files else {}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, data=data)
                else:
                    response = requests.post(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")

            return success, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        success, response = self.run_test(
            "Root API endpoint",
            "GET",
            "",
            200
        )
        return success

    def test_list_content_empty(self):
        """Test listing content when empty"""
        success, response = self.run_test(
            "List content (empty)",
            "GET",
            "content",
            200
        )
        if success and 'items' in response:
            print(f"   Found {len(response['items'])} existing items")
        return success

    def test_upload_content(self):
        """Test file upload"""
        # Create a simple test image (1x1 PNG)
        test_image_data = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChAHGbfrGuwAAAABJRU5ErkJggg==')
        
        files = {
            'file': ('test_image.png', io.BytesIO(test_image_data), 'image/png')
        }
        data = {
            'name': 'Test Image Upload',
            'tags': 'test,upload'
        }
        
        success, response = self.run_test(
            "Upload content",
            "POST",
            "content/upload",
            200,
            data=data,
            files=files
        )
        
        if success and 'id' in response:
            self.created_items.append(response['id'])
            print(f"   Created item with ID: {response['id']}")
        
        return success

    def test_list_content_with_items(self):
        """Test listing content after upload"""
        success, response = self.run_test(
            "List content (with items)",
            "GET",
            "content",
            200
        )
        if success and 'items' in response:
            print(f"   Found {len(response['items'])} items")
        return success

    def test_filter_content(self):
        """Test content filtering"""
        success, response = self.run_test(
            "Filter content by type (image)",
            "GET",
            "content?content_type=image",
            200
        )
        if success and 'items' in response:
            print(f"   Found {len(response['items'])} image items")
        return success

    def test_get_content_detail(self):
        """Test getting content detail"""
        if not self.created_items:
            print("⚠️  No items to test detail view")
            return False
            
        item_id = self.created_items[0]
        success, response = self.run_test(
            "Get content detail",
            "GET",
            f"content/{item_id}",
            200
        )
        
        if success and 'data' in response:
            print(f"   Item has data field (base64 content)")
        
        return success

    def test_download_content(self):
        """Test content download"""
        if not self.created_items:
            print("⚠️  No items to test download")
            return False
            
        item_id = self.created_items[0]
        success, response = self.run_test(
            "Download content",
            "GET",
            f"content/{item_id}/download",
            200
        )
        return success

    def test_ai_image_generation(self):
        """Test AI image generation"""
        success, response = self.run_test(
            "AI Image Generation",
            "POST",
            "generate/image",
            200,
            data={"prompt": "A simple test image of a blue circle"}
        )
        
        if success and 'items' in response and len(response['items']) > 0:
            item_id = response['items'][0]['id']
            self.created_items.append(item_id)
            print(f"   Generated image with ID: {item_id}")
        
        return success

    def test_ai_research(self):
        """Test AI research generation"""
        success, response = self.run_test(
            "AI Research",
            "POST",
            "generate/research",
            200,
            data={"query": "What are the best AI image generators in 2025?"}
        )
        
        if success and 'item_id' in response:
            self.created_items.append(response['item_id'])
            print(f"   Generated research with ID: {response['item_id']}")
        
        return success

    def test_ai_search(self):
        """Test AI tool search"""
        success, response = self.run_test(
            "AI Tool Search",
            "GET",
            "research/search?query=AI%20image%20generators",
            200
        )
        
        if success and 'tools' in response:
            print(f"   Found {len(response['tools'])} AI tools")
        
        return success

    def test_delete_content(self):
        """Test content deletion"""
        if not self.created_items:
            print("⚠️  No items to test deletion")
            return True  # Not a failure if no items
            
        item_id = self.created_items[0]
        success, response = self.run_test(
            "Delete content",
            "DELETE",
            f"content/{item_id}",
            200
        )
        
        if success:
            self.created_items.remove(item_id)
            print(f"   Deleted item {item_id}")
        
        return success

    def test_get_deleted_content(self):
        """Test getting deleted content (should fail)"""
        if len(self.created_items) == 0:
            print("⚠️  No deleted items to test")
            return True
            
        # Use a fake ID to test 404
        success, response = self.run_test(
            "Get non-existent content",
            "GET",
            "content/fake-id-12345",
            404
        )
        return success

    def test_decode_existing_content(self):
        """Test decoding existing content"""
        if not self.created_items:
            print("⚠️  No items to test decode")
            return False
            
        item_id = self.created_items[0]
        success, response = self.run_test(
            "Decode existing content",
            "POST",
            "decode",
            200,
            data={"content_id": item_id}
        )
        
        if success:
            # Verify response structure
            required_fields = ['decode_report', 'signatures', 'embedded_strings', 'file_info']
            for field in required_fields:
                if field not in response:
                    print(f"   ❌ Missing field: {field}")
                    return False
            print(f"   ✅ Decode response has all required fields")
            print(f"   ✅ Decode report length: {len(response.get('decode_report', ''))}")
            print(f"   ✅ Signatures found: {len(response.get('signatures', []))}")
            print(f"   ✅ Embedded strings: {len(response.get('embedded_strings', []))}")
            
            # Save decode result item ID if present
            if 'item_id' in response:
                self.created_items.append(response['item_id'])
                print(f"   ✅ Decode result saved with ID: {response['item_id']}")
        
        return success

    def test_decode_raw_data(self):
        """Test decoding raw uploaded data"""
        # Create test data (simple text)
        test_data = "This is a test file with some hidden data: secret123"
        test_b64 = base64.b64encode(test_data.encode()).decode()
        
        success, response = self.run_test(
            "Decode raw data",
            "POST",
            "decode",
            200,
            data={
                "raw_data": test_b64,
                "content_type": "text",
                "filename": "test_decode.txt"
            }
        )
        
        if success:
            # Verify response structure
            required_fields = ['decode_report', 'signatures', 'embedded_strings', 'file_info']
            for field in required_fields:
                if field not in response:
                    print(f"   ❌ Missing field: {field}")
                    return False
            print(f"   ✅ Raw decode response has all required fields")
            print(f"   ✅ File info: {response.get('file_info', {})}")
            
            # Save decode result item ID if present
            if 'item_id' in response:
                self.created_items.append(response['item_id'])
                print(f"   ✅ Raw decode result saved with ID: {response['item_id']}")
        
        return success

    def test_decode_invalid_content(self):
        """Test decoding with invalid content ID"""
        success, response = self.run_test(
            "Decode invalid content",
            "POST",
            "decode",
            404,
            data={"content_id": "invalid-id-12345"}
        )
        return success

    def test_decode_no_data(self):
        """Test decode with no content_id or raw_data"""
        success, response = self.run_test(
            "Decode with no data",
            "POST",
            "decode",
            400,
            data={}
        )
        return success

    def cleanup_remaining_items(self):
        """Clean up any remaining test items"""
        print(f"\n🧹 Cleaning up {len(self.created_items)} remaining items...")
        for item_id in self.created_items[:]:
            try:
                url = f"{self.base_url}/content/{item_id}"
                response = requests.delete(url)
                if response.status_code == 200:
                    print(f"   Cleaned up item {item_id}")
                    self.created_items.remove(item_id)
            except Exception as e:
                print(f"   Failed to cleanup {item_id}: {e}")

def main():
    print("🚀 Starting AI Content Platform API Tests")
    print("=" * 50)
    
    tester = AIContentPlatformTester()
    
    # Test sequence
    tests = [
        tester.test_root_endpoint,
        tester.test_list_content_empty,
        tester.test_upload_content,
        tester.test_list_content_with_items,
        tester.test_filter_content,
        tester.test_get_content_detail,
        tester.test_download_content,
        tester.test_ai_image_generation,
        tester.test_ai_research,
        tester.test_ai_search,
        tester.test_decode_existing_content,
        tester.test_decode_raw_data,
        tester.test_decode_invalid_content,
        tester.test_decode_no_data,
        tester.test_delete_content,
        tester.test_get_deleted_content,
    ]
    
    # Run all tests
    for test in tests:
        try:
            test()
        except Exception as e:
            print(f"❌ Test {test.__name__} crashed: {e}")
    
    # Cleanup
    tester.cleanup_remaining_items()
    
    # Results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())