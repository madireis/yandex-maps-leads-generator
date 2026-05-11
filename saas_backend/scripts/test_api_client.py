import requests
import json
import time

BASE_URL = "http://localhost:8001/api/v1"

def test_api():
    # 1. Register User
    print("--- 1. Registering User ---")
    user_data = {
        "email": "test@example.com",
        "password": "testpassword",
        "full_name": "Test User"
    }
    response = requests.post(f"{BASE_URL}/auth/register", json=user_data)
    if response.status_code == 200:
        print("Registration successful!")
    else:
        # User might already exist, try to skip
        if "already exists" in response.text:
            print("User already exists, proceeding to login.")
        else:
            print(f"Registration failed: {response.text}")

    # 2. Login
    print("\n--- 2. Logging In ---")
    login_data = {
        "username": "test@example.com",
        "password": "testpassword"
    }
    response = requests.post(f"{BASE_URL}/auth/login/access-token", data=login_data)
    if response.status_code == 200:
        token = response.json()["access_token"]
        print("Login successful! Token acquired.")
    else:
        print(f"Login failed: {response.text}")
        return

    headers = {"Authorization": f"Bearer {token}"}

    # 3. Create a Scraping Job
    print("\n--- 3. Creating Scraping Job ---")
    job_data = {
        "query": "restaurants",
        "location": "Moscow",
        "max_shops": 5
    }
    response = requests.post(f"{BASE_URL}/jobs/", json=job_data, headers=headers)
    if response.status_code == 200:
        job_id = response.json()["id"]
        print(f"Job created successfully! ID: {job_id}")
    else:
        print(f"Job creation failed: {response.text}")
        return

    # 4. List Jobs
    print("\n--- 4. Listing Jobs ---")
    response = requests.get(f"{BASE_URL}/jobs/", headers=headers)
    if response.status_code == 200:
        jobs = response.json()
        print(f"Found {len(jobs)} jobs.")
        for job in jobs:
            print(f"- ID: {job['id']}, Query: {job['query']}, Status: {job['status']}")
    else:
        print(f"Failed to list jobs: {response.text}")

    # 5. Check Job Status
    print(f"\n--- 5. Checking Status of Job {job_id} ---")
    for _ in range(5):
        response = requests.get(f"{BASE_URL}/jobs/{job_id}", headers=headers)
        if response.status_code == 200:
            job = response.json()
            print(f"Job Status: {job['status']}")
            if job['status'] in ['completed', 'failed']:
                break
        else:
            print(f"Failed to get job: {response.text}")
        time.sleep(2)

if __name__ == "__main__":
    try:
        test_api()
    except Exception as e:
        print(f"An error occurred: {e}")
        print("Make sure the backend is running at http://localhost:8001")
        print("and you have 'requests' installed (pip install requests)")
