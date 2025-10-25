# BilliardBoard.com - Pool Ladder Management System

A comprehensive web-based pool ladder management system built with PHP, MySQL, and vanilla JavaScript.

## 🎯 Overview

BilliardBoard.com is a complete pool ladder management system that allows players to:
- Register for ladders
- Create and manage challenges
- Record match results
- View leaderboards and statistics
- Track match history

## 📁 Project Structure

### Core Files
- `index.html` - Main landing page
- `admin.php` - Administrative dashboard (main application)
- `register-simple.php` - Player registration form

### API Structure (`api/`)

#### Core System (`api/core/`)
- `_bootstrap.php` - Main bootstrap file (CORS, database connection, error handling)
- `config.php` - Database configuration and connection settings

#### API Endpoints (`api/endpoints/`)
- `players.php` - Player management (CRUD operations)
- `ladders.php` - Ladder management (create, list, update)
- `challenges.php` - Challenge management (create, update, cancel, forfeit)
- `matches.php` - Match recording and history
- `leaderboard.php` - Leaderboard data and rankings

#### Registration (`api/registration/`)
- `register-simple.php` - Simple player registration API

#### Legacy Files (`api/not used/`)
- Contains unused legacy API files for reference

### Frontend Assets

#### JavaScript Modules
- `api-complete.js` - API communication layer
- `validation-complete.js` - Input validation utilities
- `utils-complete.js` - General utility functions
- `ui-complete.js` - User interface rendering and management
- `main-complete.js` - Main application logic and event handling

#### Styling
- `app.css` - Main stylesheet
- `app.0c190c09.css` - Compiled/minified CSS
- `landing-styles.css` - Landing page styles
- `landing-styles-new.css` - Updated landing page styles

#### Other Assets
- `js/auth.js` - Authentication utilities (legacy)
- `src/assets/hero-billiards.jpg` - Hero image
- `includes/AssetManager.php` - Asset management utility

### Configuration
- `config.env.example` - Environment configuration template
- `config/secure_config.example.php` - Secure configuration template
- `.htaccess` - Apache server configuration
- `robots.txt` - Search engine directives

### Database
- `database_improvements.sql` - Database schema improvements
- `DATABASE_UPGRADE_GUIDE.md` - Database upgrade instructions
- `README_DATABASE_UPGRADE.md` - Database upgrade documentation

### Documentation & Security
- `SECURITY.md` - Security guidelines and best practices
- `rules.html` - Game rules and regulations

### Utilities & Maintenance
- `backup_database.php` - Database backup utility
- `check_tables.php` - Database table verification
- `database_monitor.php` - Database monitoring
- `upgrade_database.php` - Database upgrade utility
- `admin-panel.php` - Administrative testing panel

### Archived Files (`_delete/`)
- Contains unused, test, and backup files
- Includes legacy versions and temporary files

## 🚀 Getting Started

### Prerequisites
- PHP 8.0 or higher
- MySQL 5.7 or higher
- Web server (Apache/Nginx)

### Installation
1. Clone or download the project files
2. Configure database connection in `api/core/config.php`
3. Import database schema (see `database_improvements.sql`)
4. Set up web server to serve the files
5. Access `admin.php` for the main application

### Database Setup
1. Create a MySQL database
2. Run the SQL commands in `database_improvements.sql`
3. Update `api/core/config.php` with your database credentials

## 🎮 Features

### Player Management
- Player registration and profile management
- Ladder assignment and ranking
- Statistics tracking (wins, losses, points)

### Challenge System
- Create challenges between players
- Rank-based challenge eligibility
- Pending challenge management
- Challenge cancellation and forfeiture

### Match Recording
- Record match results with scores
- Automatic ranking updates
- Match history tracking
- Date and time recording

### Leaderboards
- Real-time ranking display
- Multiple ladder support
- Pagination for large player lists
- Export functionality (CSV, JSON)

### Administrative Features
- Ladder creation and management
- Player administration
- System monitoring
- Data export and backup

## 🔧 API Endpoints

### Players API (`api/endpoints/players.php`)
- `GET ?ladder=all` - Get all players
- `GET ?ladder={slug}` - Get players for specific ladder
- `POST` - Create new player
- `PUT` - Update player information
- `DELETE` - Remove player

### Ladders API (`api/endpoints/ladders.php`)
- `GET` - Get all ladders
- `POST` - Create new ladder
- `PUT` - Update ladder information
- `DELETE` - Remove ladder

### Challenges API (`api/endpoints/challenges.php`)
- `GET ?ladder={slug}` - Get challenges for ladder
- `POST` - Create new challenge
- `PUT` - Update challenge status
- `DELETE` - Cancel challenge

### Matches API (`api/endpoints/matches.php`)
- `GET ?ladder={slug}` - Get match history
- `POST` - Record new match result

## 🛡️ Security Features

- CORS protection
- Input validation and sanitization
- SQL injection prevention (prepared statements)
- Rate limiting
- Security headers
- CSRF protection (where applicable)

## 📱 Responsive Design

- Mobile-friendly interface
- Responsive navigation
- Touch-friendly controls
- Adaptive layouts

## 🔄 Data Flow

1. **Player Registration**: `register-simple.php` → `api/registration/register-simple.php`
2. **Admin Access**: `admin.php` → JavaScript modules → API endpoints
3. **Challenge Creation**: UI → `api/endpoints/challenges.php` → Database
4. **Match Recording**: UI → `api/endpoints/matches.php` → Database
5. **Data Display**: API endpoints → JavaScript → UI rendering

## 🗂️ File Organization

The project follows a modular structure:
- **Separation of Concerns**: API, UI, and business logic are separated
- **Modular JavaScript**: Functionality split into focused modules
- **Organized API**: Endpoints grouped by functionality
- **Clean Architecture**: Core files separated from endpoints

## 🚨 Important Notes

- The system is designed for open access (no authentication required)
- All API endpoints are publicly accessible
- Database credentials should be secured in production
- Regular backups are recommended
- Monitor system performance and database health

## 📞 Support

For issues or questions:
1. Check the console for JavaScript errors
2. Verify database connectivity
3. Review API endpoint responses
4. Check server error logs

## 🔄 Version History

- **Current**: Modular architecture with organized API structure
- **Previous**: Monolithic JavaScript with flat API structure
- **Legacy**: User authentication system (removed)

---

*Last updated: January 2025*

