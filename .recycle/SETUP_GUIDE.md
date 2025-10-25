# BilliardBoard.com Setup Guide

## Quick Start

### 1. Database Setup
1. Create a MySQL database named `billiardboard` (or your preferred name)
2. Import the database schema:
   ```sql
   -- Run the commands from database_improvements.sql
   -- This will create all necessary tables with proper structure
   ```

### 2. Configuration
1. Copy `config.env.example` to `config.env` (if using environment variables)
2. Update `api/core/config.php` with your database credentials:
   ```php
   $host = 'localhost';
   $dbname = 'billiardboard';
   $username = 'your_username';
   $password = 'your_password';
   ```

### 3. Web Server Setup
1. Point your web server document root to the project directory
2. Ensure PHP 8.0+ is installed and enabled
3. Ensure MySQL extension is available

### 4. Test Installation
1. Visit `admin.php` - should load the admin dashboard
2. Visit `register-simple.php` - should show registration form
3. Check browser console for any JavaScript errors

## File Permissions
Ensure the web server has read access to all files and write access to:
- `cache/` directory (if using caching)
- Any log directories

## Database Tables
The system uses these main tables:
- `players` - Player information and statistics
- `ladders` - Ladder definitions
- `challenges` - Challenge records
- `matches` - Match results and history

## Troubleshooting

### Common Issues

#### "Database connection failed"
- Check database credentials in `api/core/config.php`
- Verify MySQL server is running
- Check database name exists

#### "API endpoints returning 500 errors"
- Check PHP error logs
- Verify all required PHP extensions are installed
- Check file permissions

#### "JavaScript errors in console"
- Verify all JS files are loading correctly
- Check for CORS issues
- Ensure API endpoints are accessible

#### "Admin page not loading data"
- Check browser network tab for failed API calls
- Verify database has data in tables
- Check console for JavaScript errors

### Debug Mode
To enable debug mode, add this to `api/core/config.php`:
```php
error_reporting(E_ALL);
ini_set('display_errors', 1);
```

## Production Considerations

### Security
- Change default database credentials
- Implement rate limiting
- Add authentication if needed
- Use HTTPS in production
- Regular security updates

### Performance
- Enable PHP opcache
- Use database indexes
- Implement caching if needed
- Monitor database performance

### Backup
- Regular database backups
- File system backups
- Test restore procedures

## Support
For issues:
1. Check browser console for errors
2. Check server error logs
3. Verify database connectivity
4. Test API endpoints directly

---

*Last updated: January 2025*

