# 🗄️ Current Database Structure - BilliardBoard.com

## 📋 **Active Tables**

### **1. `players` Table (Main User System)**
**Purpose**: Stores all user accounts and player data
```sql
- id (Primary Key)
- name (Player name)
- email (Login email - UNIQUE per ladder)
- phone (Phone number)
- password (Hashed password)
- ladder_id (Foreign key to ladders)
- rank (Current ladder position, NULL for unranked)
- points (Total points)
- matches (Total matches played)
- wins_m (Wins from matches)
- losses_m (Losses from matches)
- wins_f (Wins from forfeits - unused)
- losses_f (Losses from forfeits - unused)
- forfeits (Forfeit count)
- status (active/inactive)
- role (player/admin/guest)
- notes (Player notes)
- created_at, updated_at (Timestamps)
```

### **2. `challenges` Table**
**Purpose**: Manages challenge requests between players
```sql
- id (Primary Key)
- ladder_id (Foreign key to ladders)
- challenger_id (Foreign key to players)
- defender_id (Foreign key to players)
- status (pending/completed/cancelled)
- scheduled_at (Optional scheduled time)
- created_at, updated_at (Timestamps)
```

### **3. `matches` Table**
**Purpose**: Records completed matches and results
```sql
- id (Primary Key)
- ladder_id (Foreign key to ladders)
- winner_id (Foreign key to players)
- loser_id (Foreign key to players)
- challenger_id (Foreign key to players)
- defender_id (Foreign key to players)
- challenger_score (Score of challenger)
- defender_score (Score of defender)
- result (played/forfeited)
- challenge_id (Foreign key to challenges)
- completed_at (When match was completed)
- created_at (When match record was created)
```

### **4. `ladders` Table**
**Purpose**: Defines different ladder competitions
```sql
- id (Primary Key)
- name (Ladder name)
- slug (URL-friendly name)
- description (Optional description)
- created_at, updated_at (Timestamps)
```

### **5. `rate_limits` Table (New)**
**Purpose**: Implements rate limiting for security
```sql
- id (Primary Key)
- identifier (IP address or user ID)
- endpoint (API endpoint name)
- request_count (Number of requests)
- last_request (Last request timestamp)
- blocked_until (Block expiration time)
- created_at, updated_at (Timestamps)
```

## 🚫 **Removed Tables**

### **`users` Table - REMOVED**
- **Reason**: Not being used by the application
- **Replacement**: `players` table handles all user functionality
- **Impact**: None - all authentication uses `players` table

## 🔗 **Table Relationships**

```
ladders (1) ←→ (many) players
players (1) ←→ (many) challenges (as challenger)
players (1) ←→ (many) challenges (as defender)
challenges (1) ←→ (1) matches
players (1) ←→ (many) matches (as winner)
players (1) ←→ (many) matches (as loser)
```

## 🎯 **Key Design Decisions**

### **1. Single User Table (`players`)**
- **Why**: Combines authentication with player data
- **Benefits**: Simpler queries, no joins needed for user info
- **Security**: All user data in one secure table

### **2. Role-Based System**
- **Roles**: `player`, `admin`, `guest`
- **Permissions**: Handled in application logic
- **Flexibility**: Easy to add new roles

### **3. Ladder-Based Organization**
- **Multiple Ladders**: Players can be in different competitions
- **Isolation**: Each ladder is independent
- **Scalability**: Easy to add new ladders

### **4. Challenge-Based Matches**
- **Workflow**: Challenge → Match → Ranking Update
- **Flexibility**: Supports different match types
- **Audit Trail**: Complete history of all interactions

## 🛡️ **Security Features**

### **Authentication**
- **Password Hashing**: PHP `password_hash()` with `PASSWORD_DEFAULT`
- **Session Management**: Secure session cookies
- **Rate Limiting**: IP-based request limiting

### **Data Protection**
- **Input Validation**: Comprehensive validation on all inputs
- **SQL Injection Prevention**: Prepared statements throughout
- **XSS Protection**: HTML escaping on all outputs

### **Access Control**
- **Role-Based Permissions**: Different access levels
- **Ladder Isolation**: Players only see their ladder data
- **API Protection**: Authentication required for all endpoints

## 📊 **Performance Optimizations**

### **Indexes**
- **Email Lookup**: `idx_email` for login performance
- **Ladder Queries**: `idx_ladder_rank` for leaderboards
- **Challenge Status**: `idx_ladder_status_created` for filtering
- **Rate Limiting**: `idx_identifier_endpoint` for security

### **Query Optimization**
- **Prepared Statements**: All database queries use prepared statements
- **Efficient Joins**: Minimal joins needed due to design
- **Caching**: Frontend caches API responses

## 🔧 **Maintenance**

### **Regular Tasks**
- **Cleanup Rate Limits**: Remove old rate limiting records
- **Backup Database**: Regular automated backups
- **Monitor Performance**: Track query performance
- **Update Statistics**: Keep MySQL statistics current

### **Monitoring**
- **Error Logs**: Track application errors
- **Rate Limiting**: Monitor for abuse patterns
- **Performance**: Watch for slow queries
- **Security**: Monitor for suspicious activity

## ✅ **Current Status**

- **Database**: ✅ Clean and optimized
- **Security**: ✅ Comprehensive protection
- **Performance**: ✅ Well-indexed and fast
- **Maintainability**: ✅ Clear structure and relationships
- **Scalability**: ✅ Ready for growth

---

**Last Updated**: January 2025
**Version**: 2.0 (Post-cleanup)
**Status**: Production Ready ✅
