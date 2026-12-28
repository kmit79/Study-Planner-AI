# Study Planner AI

מערכת Full Stack לניהול לימודים אישית (React + Express + MongoDB + OpenAI API).
המשתמשים יכולים להירשם, להתחבר, לנהל קורסים ומשימות, לעקוב אחר התקדמות ולקבל הצעות לתוכנית לימודים מותאמת באמצעות AI.

## מבנה הפרויקט

```text
Study Planner AI/
├── server/
│   ├── config/db.js              # חיבור ל-MongoDB באמצעות Mongoose
│   ├── models/                   # מודלים: User, Course, Task
│   ├── middlewares/auth.js       # אימות JWT ושליפת userId
│   ├── controllers/              # לוגיקת auth, courses, tasks, ai
│   ├── routes/                   # נתיבי Express API
│   ├── server.js                 # נקודת הכניסה לשרת
│   ├── .env.example              # דוגמה למשתני סביבה
│   └── package.json
└── client/
    ├── src/
    │   ├── api/client.js         # עזר לביצוע בקשות HTTP עם Bearer Token
    │   ├── components/           # Navbar, ProtectedRoute
    │   ├── pages/                # AuthPage, DashboardPage, CoursePage
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## דרישות מקדימות

- Node.js (מומלץ v18 ומעלה)
- MongoDB (מקומי או MongoDB Atlas)
- מפתח OpenAI API (אופציונלי — אם אינו מוגדר, ניהול הקורסים והמשימות הידני עדיין פועל כרגיל)

## התקנה והרצה

### 1. צד השרת (`server`)

```bash
cd server
npm install
```

צרו קובץ `server/.env` על בסיס `server/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/study-planner-ai
JWT_SECRET=your_strong_random_secret
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4o-mini
CLIENT_ORIGIN=http://localhost:5173
```

> שימו לב: קובץ `.env` מוחרג ב-`.gitignore` ואין להעלות אותו ל-GitHub.

הפעלת השרת:

```bash
# מצב פיתוח (הפעלה מחדש אוטומטית)
npm run dev

# מצב רגיל
npm start
```

בדיקת תקינות השרת: `GET http://localhost:5000/api/health`

### 2. צד הלקוח (`client`)

בטרמינל נפרד:

```bash
cd client
npm install
npm run dev
```

פתחו את הדפדפן בכתובת `http://localhost:5173`.
שרת הפיתוח של Vite מעביר אוטומטית בקשות `/api` אל `http://localhost:5000`.

לבניית גרסת פרודקשן:

```bash
npm run build
```

## נתיבי ה-API

| שיטה | נתיב | אימות | תיאור |
| --- | --- | --- | --- |
| `GET` | `/api/health` | ללא | בדיקת תקינות השרת |
| `POST` | `/api/auth/register` | ללא | הרשמת משתמש חדש (סיסמה מוצפנת ב-bcrypt) |
| `POST` | `/api/auth/login` | ללא | התחברות והחזרת JWT |
| `GET` | `/api/courses` | Bearer JWT | החזרת הקורסים של המשתמש המחובר בלבד |
| `POST` | `/api/courses` | Bearer JWT | יצירת קורס חדש (`userId` נקבע מה-JWT) |
| `PUT` | `/api/courses/:id` | Bearer JWT | עדכון קורס בבעלות המשתמש |
| `DELETE` | `/api/courses/:id` | Bearer JWT | מחיקת קורס וכל המשימות המשויכות אליו |
| `GET` | `/api/courses/:id/tasks` | Bearer JWT | החזרת המשימות של קורס בבעלות המשתמש |
| `POST` | `/api/courses/:id/tasks` | Bearer JWT | יצירת משימה חדשה (`completed: false`) |
| `PUT` | `/api/tasks/:id` | Bearer JWT | עדכון משימה או סימון השלמה (ללא שינוי `courseId`) |
| `DELETE` | `/api/tasks/:id` | Bearer JWT | מחיקת משימה בבעלות המשתמש |
| `POST` | `/api/courses/:id/plan` | Bearer JWT | יצירת הצעות לתוכנית לימודים באמצעות OpenAI (ללא שמירה אוטומטית) |

## אבטחה

- אימות באמצעות JWT בכותרת `Authorization: Bearer <token>` לכל נתיב מוגן.
- בדיקת בעלות בצד השרת על כל קורס ומשימה לפני קריאה, עדכון או מחיקה.
- הצפנת סיסמאות עם `bcrypt` ואי-החזרת שדה `password` בתגובות.
- שמירת סודות (`MONGO_URI`, `JWT_SECRET`, `OPENAI_API_KEY`) בקובץ `.env` בצד השרת בלבד.
- הממשק אינו פונה ישירות ל-MongoDB או ל-OpenAI API.
