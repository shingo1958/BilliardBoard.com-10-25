# 🗄️ Database Upgrade Guide for BilliardBoard.com

## ⚠️ **IMPORTANT SAFETY NOTES**

1. **ALWAYS BACKUP YOUR DATABASE FIRST**
2. **Run commands one at a time**
3. **Test each command before proceeding**
4. **Monitor your application after each change**

## 📋 **Step-by-Step Implementation**

### **Step 1: Create Database Backup**
```bash
# In cPanel or command line
mysqldump -u sunca_bb_user -p sunca_bb_prod > backup_before_upgrade_$(date +%Y%m%d_%H%M%S).sql
```

### **Step 2: Critical Fixes (Run in Order)**

#### **2.1 Convert Players Table to InnoDB**
```sql
ALTER TABLE players ENGINE=InnoDB;
```
**Why**: MyISAM doesn't support foreign keys, transactions, or crash recovery.

#### **2.2 Fix Character Set Consistency**
```sql
ALTER TABLE players CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
```
**Why**: Ensures all tables use the same character encoding.

#### **2.3 Add Missing Foreign Key Constraint**
```sql
ALTER TABLE players 
ADD CONSTRAINT fk_players_ladder_id 
FOREIGN KEY (ladder_id) REFERENCES ladders(id) ON DELETE SET NULL;
```
**Why**: Ensures data integrity between players and ladders.

### **Step 3: Performance Improvements**

#### **3.1 Add Essential Indexes**
```sql
-- Player authentication index
ALTER TABLE players ADD INDEX idx_email_active (email, status);

-- Email lookup index
ALTER TABLE players ADD INDEX idx_email (email);

-- Ladder-based queries
ALTER TABLE players ADD INDEX idx_ladder_rank (ladder_id, rank);

-- Player performance index
ALTER TABLE players ADD INDEX idx_ladder_points (ladder_id, points);

-- Challenge performance index
ALTER TABLE challenges ADD INDEX idx_ladder_status_created (ladder_id, status, created_at);

-- Match performance index
ALTER TABLE matches ADD INDEX idx_ladder_completed (ladder_id, completed_at);
```

### **Step 4: Data Validation (Optional)**
```sql
-- Email format validation
ALTER TABLE users ADD CONSTRAINT chk_email_format 
CHECK (email IS NULL OR email REGEXP '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

-- Positive statistics validation
ALTER TABLE players ADD CONSTRAINT chk_positive_stats 
CHECK (wins_m >= 0 AND losses_m >= 0 AND wins_f >= 0 AND losses_f >= 0 AND points >= 0);
```

### **Step 5: Create Useful Views**
```sql
-- Leaderboard view
CREATE OR REPLACE VIEW leaderboard_view AS
SELECT 
    p.id, p.name, l.name as ladder_name, l.slug as ladder_slug,
    p.rank, p.wins_m, p.losses_m, p.wins_f, p.losses_f,
    p.points, p.matches,
    CASE 
        WHEN p.matches > 0 THEN ROUND((p.wins_m / p.matches) * 100, 2)
        ELSE 0 
    END as win_percentage,
    p.status, p.created_at
FROM players p
JOIN ladders l ON p.ladder_id = l.id
WHERE p.status = 'active'
ORDER BY l.name, p.rank;
```

## 🔍 **Verification Steps**

After each step, run these queries to verify:

### **Check Storage Engines**
```sql
SELECT TABLE_NAME, ENGINE, TABLE_COLLATION 
FROM information_schema.TABLES 
WHERE TABLE_SCHEMA = 'sunca_bb_prod' 
ORDER BY TABLE_NAME;
```

### **Check Foreign Keys**
```sql
SELECT 
    TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME,
    REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE 
WHERE TABLE_SCHEMA = 'sunca_bb_prod' 
AND REFERENCED_TABLE_NAME IS NOT NULL;
```

### **Check Indexes**
```sql
SELECT 
    TABLE_NAME, INDEX_NAME, COLUMN_NAME, NON_UNIQUE
FROM information_schema.STATISTICS 
WHERE TABLE_SCHEMA = 'sunca_bb_prod' 
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;
```

## 🚨 **Troubleshooting**

### **If a command fails:**
1. Check the error message
2. Verify table names and column names
3. Check MySQL version compatibility
4. Some constraints may not work on older MySQL versions

### **Common Issues:**
- **"Table doesn't exist"**: Check table name spelling
- **"Column doesn't exist"**: Verify column names in your schema
- **"Constraint already exists"**: Skip that command
- **"Check constraint not supported"**: Skip constraint commands on older MySQL

## 📊 **Expected Results**

After completion, you should see:
- ✅ All tables using InnoDB engine
- ✅ All tables using utf8mb4 character set
- ✅ Foreign key constraints properly set
- ✅ Performance indexes in place
- ✅ Data validation constraints active

## 🎯 **Next Steps**

After database improvements:
1. Test your application thoroughly
2. Monitor performance improvements
3. Consider implementing the audit logging
4. Plan for regular database maintenance

## 📞 **Need Help?**

If you encounter any issues:
1. Check the error message carefully
2. Verify your MySQL version
3. Test commands on a development database first
4. Contact support if needed


