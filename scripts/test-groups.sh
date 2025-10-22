#!/bin/bash

BASE_URL="http://localhost:3000"

echo "Testing Groups API..."

# Step 1: Login
echo -e "\n1. Logging in..."
LOGIN_RESPONSE=$(curl -s -X POST \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}' \
  ${BASE_URL}/auth/login)

TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"token":"[^"]*' | grep -o '[^"]*$')

if [ -z "$TOKEN" ]; then
  echo "Login failed. Response:"
  echo $LOGIN_RESPONSE
  exit 1
fi

echo "Login successful!"

# Step 2: Join group
echo -e "\n2. Joining group..."
JOIN_RESPONSE=$(curl -s -X POST \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  ${BASE_URL}/groups/1/join)

echo "Join response:"
echo $JOIN_RESPONSE | python -m json.tool

# Step 3: List members
echo -e "\n3. Listing group members..."
MEMBERS_RESPONSE=$(curl -s -X GET \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  ${BASE_URL}/groups/1/members)

echo "Members response:"
echo $MEMBERS_RESPONSE | python -m json.tool

# Step 4: Get leaderboard
echo -e "\n4. Getting leaderboard..."
LEADERBOARD_RESPONSE=$(curl -s -X GET \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  ${BASE_URL}/groups/leaderboard)

echo "Leaderboard response:"
echo $LEADERBOARD_RESPONSE | python -m json.tool