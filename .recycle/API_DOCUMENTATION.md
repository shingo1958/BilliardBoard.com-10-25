# BilliardBoard.com API Documentation

## Base URL
All API endpoints are relative to the `api/` directory.

## Authentication
Currently, no authentication is required. All endpoints are publicly accessible.

## Response Format
All API responses follow this format:
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message"
}
```

Error responses:
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

## Core Endpoints

### Players API (`api/endpoints/players.php`)

#### Get All Players
```
GET /api/endpoints/players.php?ladder=all
```
Returns all players from all ladders.

#### Get Players for Specific Ladder
```
GET /api/endpoints/players.php?ladder={ladder_slug}
```
Returns players for a specific ladder.

#### Create Player
```
POST /api/endpoints/players.php
Content-Type: application/json

{
  "op": "create",
  "name": "Player Name",
  "email": "player@email.com",
  "phone": "1234567890",
  "ladder": "ladder-slug"
}
```

#### Update Player
```
POST /api/endpoints/players.php
Content-Type: application/json

{
  "op": "update",
  "id": 123,
  "name": "Updated Name",
  "email": "new@email.com"
}
```

#### Delete Player
```
POST /api/endpoints/players.php
Content-Type: application/json

{
  "op": "delete",
  "id": 123
}
```

### Ladders API (`api/endpoints/ladders.php`)

#### Get All Ladders
```
GET /api/endpoints/ladders.php
```
Returns all available ladders.

#### Create Ladder
```
POST /api/endpoints/ladders.php
Content-Type: application/json

{
  "op": "create",
  "name": "Ladder Name",
  "description": "Ladder description"
}
```

#### Update Ladder
```
POST /api/endpoints/ladders.php
Content-Type: application/json

{
  "op": "update",
  "id": 123,
  "name": "Updated Name"
}
```

#### Delete Ladder
```
POST /api/endpoints/ladders.php
Content-Type: application/json

{
  "op": "delete",
  "id": 123
}
```

### Challenges API (`api/endpoints/challenges.php`)

#### Get Challenges
```
GET /api/endpoints/challenges.php?ladder={ladder_slug}
GET /api/endpoints/challenges.php?ladder=all
```
Returns challenges for a specific ladder or all ladders.

#### Create Challenge
```
POST /api/endpoints/challenges.php
Content-Type: application/json

{
  "op": "create",
  "challenger_id": 123,
  "defender_id": 456,
  "ladder": "ladder-slug"
}
```

#### Update Challenge Status
```
POST /api/endpoints/challenges.php
Content-Type: application/json

{
  "op": "update",
  "id": 789,
  "status": "completed"
}
```

#### Cancel Challenge
```
POST /api/endpoints/challenges.php
Content-Type: application/json

{
  "op": "update",
  "id": 789,
  "status": "cancelled"
}
```

### Matches API (`api/endpoints/matches.php`)

#### Get Match History
```
GET /api/endpoints/matches.php?ladder={ladder_slug}
GET /api/endpoints/matches.php?ladder=all
```
Returns match history for a specific ladder or all ladders.

#### Record Match
```
POST /api/endpoints/matches.php
Content-Type: application/json

{
  "op": "create",
  "challenge_id": 789,
  "winner_id": 123,
  "challenger_score": 5,
  "defender_score": 3
}
```

### Leaderboard API (`api/endpoints/leaderboard.php`)

#### Get Leaderboard
```
GET /api/endpoints/leaderboard.php?ladder={ladder_slug}
```
Returns ranked players for a specific ladder.

## Registration API

### Simple Registration (`api/registration/register-simple.php`)

#### Register New Player
```
POST /api/registration/register-simple.php
Content-Type: application/json

{
  "fullName": "Player Name",
  "email": "player@email.com",
  "phone": "1234567890",
  "ladder": "ladder-slug"
}
```

## Error Codes

- `400` - Bad Request (missing required fields)
- `404` - Not Found (ladder/player not found)
- `500` - Internal Server Error (database/server error)

## Common Error Messages

- `"ladder_required"` - Ladder parameter is required
- `"ladder_not_found"` - Specified ladder does not exist
- `"name_and_ladder_required"` - Name and ladder are required for player creation
- `"player_not_found"` - Specified player does not exist
- `"challenge_not_found"` - Specified challenge does not exist
- `"invalid_operation"` - Invalid operation specified
- `"missing_required_fields"` - Required fields are missing

## Rate Limiting

Currently, no rate limiting is implemented. Consider implementing rate limiting for production use.

## CORS

CORS is configured to allow requests from the same origin. For cross-origin requests, update the CORS headers in `api/core/_bootstrap.php`.

---

*Last updated: January 2025*

