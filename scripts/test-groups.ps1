# Test script for groups functionality
$baseUrl = "http://localhost:3000"
$headers = @{ "Content-Type" = "application/json" }

Write-Host "Testing Groups API..."

# Step 1: Login
Write-Host "1. Logging in..."
$loginBody = @{
    email = "john@example.com"
    password = "password123"
} | ConvertTo-Json

try {
    $loginResponse = Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method Post -Headers $headers -Body $loginBody
    Write-Host "Login successful!"
    $token = $loginResponse.token
    
    # Set auth headers
    $authHeaders = @{ 
        "Content-Type" = "application/json"
        "Authorization" = "Bearer $token"
    }

    # Step 2: Join group
    Write-Host "`n2. Joining group..."
    $joinResponse = Invoke-RestMethod -Uri "$baseUrl/groups/1/join" -Method Post -Headers $authHeaders
    Write-Host "Join response:"
    Write-Host ($joinResponse | ConvertTo-Json)

    # Step 3: List members
    Write-Host "`n3. Listing group members..."
    $membersResponse = Invoke-RestMethod -Uri "$baseUrl/groups/1/members" -Method Get -Headers $authHeaders
    Write-Host "Members response:"
    Write-Host ($membersResponse | ConvertTo-Json)

    # Step 4: Get leaderboard
    Write-Host "`n4. Getting leaderboard..."
    $leaderboardResponse = Invoke-RestMethod -Uri "$baseUrl/groups/leaderboard" -Method Get -Headers $authHeaders
    Write-Host "Leaderboard response:"
    Write-Host ($leaderboardResponse | ConvertTo-Json)

} catch {
    Write-Host "Error occurred:"
    Write-Host $_.Exception.Message
    if ($_.Exception.Response) {
        $result = $_.Exception.Response.GetResponseStream()
        $reader = New-Object System.IO.StreamReader($result)
        $reader.BaseStream.Position = 0
        $reader.DiscardBufferedData()
        $responseBody = $reader.ReadToEnd()
        Write-Host "Response body:"
        Write-Host $responseBody
    }
}