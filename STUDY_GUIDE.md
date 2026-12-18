# Mini CRM (MERN) Study Guide, in simple words

Read this once on the bus, then open the linked files and match the words to the code.

**Honest status.** You typed and debugged the backend basics yourself: the server, routes, Mongoose models, CRUD, register/login, role checks. The final **React frontend** and the **rewritten [backend/server.js](backend/server.js)** were written by Claude after you asked. Browser-tested: login, dashboard, staff page, logout. Do not say "I wrote all of it". Do say "I built the backend step by step and I can explain the whole project."

---

## 1. The big picture: a restaurant

| Restaurant | Your project | Files |
|---|---|---|
| Customer | The browser running React | [frontend/src](frontend/src) |
| Waiter carrying orders | HTTP requests and JSON | [frontend/src/api.js](frontend/src/api.js) |
| Kitchen | Express server in Node | [backend/server.js](backend/server.js) |
| Pantry and fridge | MongoDB (in the cloud, Atlas) | models in [backend/models](backend/models) |
| The menu | The API: the list of routes you may ask for | routes in server.js |

An order's journey:

```
Browser -> [guard 1: protect] -> [guard 2: allowRoles] -> route code -> Mongoose -> MongoDB -> JSON back
```

**MERN** = **M**ongoDB + **E**xpress + **R**eact + **N**ode. Just the four tools above.

---

## 2. What you learnt

### Node, npm, Express
- **Node.js** lets JavaScript run on a normal computer, outside Chrome. Before Node, JS lived only inside browsers.
- **npm** = Node Package Manager. An app store for code other people wrote. `npm i express` downloads Express. [backend/package.json](backend/package.json) is the shopping list.
- **Express** is a recipe kit for building servers. Node alone can do it too, but it takes many more lines.
- A **route** = method + URL + what to do: `app.get("/api/leads", ...)`.
- `req` is the request (what the customer ordered). `res` is the response (the plate you send back).
- A **port** is a numbered door on your computer (3000). **localhost** means "this computer".

### HTTP methods and status codes
Four verbs, like four kinds of order:

| Method | Meaning | Example in the project |
|---|---|---|
| GET | read | list leads |
| POST | create | add a lead |
| PATCH | change part of something | change a lead's status |
| DELETE | remove | delete a lead |

Status codes are the kitchen's reply, grouped by first digit:
- **2xx** = worked (200 OK, 201 Created)
- **4xx** = the customer made a mistake (400 bad data, 401 not logged in, 403 not allowed, 404 not found)
- **5xx** = the kitchen failed (500)

**401 vs 403, the nightclub.** 401: the bouncer says "no ID, who are you?" 403: he checks your ID and says "you're not on the VIP list." Both mean "no", for different reasons.

**JSON** is plain text that looks like a JavaScript object: `{ "name": "Meera" }`. It's the language the waiter and kitchen share.

### Middleware: security checkpoints
Middleware is a function that sits on the path between the request and your route. It gets `(req, res, next)`. It either lets you through by calling `next()`, or stops you by sending an error.

- `express.json()` is a translator. It turns the raw text of a request into a JavaScript object in `req.body`.
- `protect` is a checkpoint that asks "do you have a valid wristband (token)?"
- `allowRoles("Admin")` is a second checkpoint that asks "is your wristband the right colour?"

Both are in [backend/server.js](backend/server.js).

### MongoDB and Mongoose
- MongoDB keeps **documents** (like JSON objects) in **collections** (like folders of similar documents).
- **Atlas** is MongoDB hosted in the cloud, so you installed nothing.
- A **schema** is a blank form with rules ("name is required", "status must be New, Contacted, Converted or Lost"). A **model** is the clerk who files forms using those rules. See [Lead.js](backend/models/Lead.js) and [Staff.js](backend/models/Staff.js).
- **Validation** means bad forms are rejected before they are saved. `unique: true` on email means two people can't share a login.
- The connection string is a secret key to your database. It lives in `backend/.env`, and [.gitignore](backend/.gitignore) keeps `.env` off GitHub.

### async/await: waiting without freezing
Asking the database takes time, like ordering from the fridge. A **promise** is a receipt that says "your result is coming". `await` means "wait here for my result, but let the kitchen keep serving others". `try/catch` is your plan B if the fridge is empty: send a clean error instead of crashing.

### Authentication (who are you) and authorization (what may you do)
- **bcrypt hashing** is like a meat grinder. You can turn a steak into mince, but never mince back into a steak. The database stores only the mince (`passwordHash`). To check a login, you grind the typed password the same way and compare. **Salt** is random seasoning added first, so two people with the same password get different mince.
- **JWT** is a **concert wristband**. At login the server stamps one with a secret stamp (`JWT_SECRET`) and writes your id and role on it. At each request the guard only checks "is the stamp genuine and not expired?" The server keeps **no guest list**. That's called **stateless**. The wristband text can be read by anyone, but nobody can change it without breaking the stamp. So never put secrets on it.
- **Weakness of a wristband:** the club can't cancel one before it expires. That's why a role change only works after you log in again.
- **Same error message for wrong email and wrong password.** If the club said "no such member", a stranger could test names until one works. That attack is **user enumeration**.
- **Record-level rule** (`canAccess`): an Employee may only touch leads assigned to them. Having the right wristband colour isn't enough. It must be *your* lead.
- **Mass assignment:** imagine a form with a hidden box "make me admin". If the server blindly copies all fields, someone can tick it. `pick(req.body, LEAD_FIELDS)` copies only the fields you allow.
- **Why the backend checks, not just React:** hiding the Delete button is like painting a door shut. Anyone can still walk to the real door (the API URL) with Thunder Client. The backend lock is the real security.

### JavaScript interview topics
- **Event loop:** Node has one chef. He does everything on the counter first (normal code). Then quick jobs on his sticky notes (**microtasks**: promises). Then timers (**macrotasks**: `setTimeout`). So the order of `A, setTimeout B, promise C, D` is **A D C B**.
- **Closure:** a function that carries a backpack of the variables it grew up with. A counter function keeps its `count` in the backpack even after the outer function has finished.

### React
- **Component:** a reusable function that returns a piece of screen (JSX). Like a LEGO brick.
- **Props:** ingredients handed to a component. Read-only.
- **State (`useState`):** a whiteboard in the shop. Change what's on it, and the shop reprints the sign (the screen redraws). `const [count, setCount] = useState(0)`.
- **`useEffect`:** a to-do list that says "after the shop opens, do this". `[]` means once. Used in [Leads.jsx](frontend/src/pages/Leads.jsx) to fetch leads.
- **Context API:** a loudspeaker. Any room can hear "who is logged in" without passing a note through every room. See [AuthContext.jsx](frontend/src/AuthContext.jsx).
- **React Router:** the building's signboards. URL `/leads` shows the Leads page. `Protected` in [App.jsx](frontend/src/App.jsx) is a door guard that sends visitors without a wristband back to Login.
- **Virtual DOM:** React keeps a cheap sketch of the page. When data changes, it draws a new sketch, plays "spot the difference", and repaints only the changed spots. That's faster than repainting everything.
- **CORS:** the browser is a protective receptionist who won't let your page collect data from another building (another origin) unless that building says "yes, let them in". `app.use(cors())` is the server saying yes. Thunder Client isn't a browser, so it never met the receptionist.

---

## 3. Where you got stuck, and what each taught you

| What happened | Plain-words cause | Lesson |
|---|---|---|
| `Cannot find module '...server.js'` | You were standing in the wrong folder | Look at the terminal prompt to see which folder you're in |
| Old answers kept appearing | An old server was still holding port 3000 | One door, one occupant. Find it with `netstat -ano \| findstr :3000` and stop it with `taskkill /PID <id> /F` |
| `querySrv ECONNREFUSED` | Your network wouldn't answer the "phone book" lookup for the `mongodb+srv` address | Use another DNS (`dns.setServers`) |
| `injected env (0)`, `uri must be a string` | `.env` was empty or unsaved, so the secret was missing | Save the file. Read the first error line |
| `bad auth` | Wrong database password | Reset it, use letters and numbers only |
| `Cannot DELETE /api/leads:123` | A colon instead of a slash | The colon exists only inside code, never in the URL |
| Request hung forever | The route had comments but no code, so no reply was ever sent | Every path must send exactly one response |
| `lead is not defined` | You used a name that was never created (it was still a comment) | A `ReferenceError` means "that name doesn't exist" |
| "Lead deleted", but nothing was deleted | The route lied: it never called the database | A success message proves nothing. Check the data |
| `E11000 duplicate key` | The same email twice | Good news: `unique: true` works |
| `/api/auth/delete` gave 404 | That route doesn't exist | `/auth` is for login. Leads use `/api/leads` |

Questions you missed, so study them again:
- JWT: the server does **not** store it (wristband, no guest list).
- Event loop order (A D C B).
- Closure counter (prints 1 2 3).
- Hashing: the reason is "one-way and salted", not "long and unguessable".
- Why the 404 line needs `return` (without it, the code keeps going and tries to send a second reply).

---

## 4. Yet to cover (with analogies)

### Must do before or soon after the interview
1. **Read your own code once, top to bottom.** [backend/server.js](backend/server.js) first, then the React files in this order: [api.js](frontend/src/api.js), [AuthContext.jsx](frontend/src/AuthContext.jsx), [App.jsx](frontend/src/App.jsx), [Login.jsx](frontend/src/pages/Login.jsx), [Leads.jsx](frontend/src/pages/Leads.jsx). An interviewer will point at a line and ask "what does this do?"
2. **Test the other roles.** Create a Manager and an Employee on the Staff page and log in as each. Check what each can and can't see. Right now only Admin is tested.
3. **Closures, promises and `var`/`let`/`const`.** Plain JavaScript questions come up in every intern interview.

### Backend topics not yet covered
- **GET one lead by id.** The reading counterpart of PATCH and DELETE. Easy: `Lead.findById`.
- **Central error handler.** Right now every route has its own `try/catch`. One special middleware at the bottom can catch all errors in one place, like a single complaints desk.
- **Indexes.** An index in MongoDB is a book's index page: instead of reading every page to find "Wipro", you jump straight to it. Add them on fields you filter by often, like `status` and `assignedTo`.
- **Pagination.** You have it (`skip` and `limit`). The analogy is a book: show 10 leads per "page" instead of the whole book.
- **Input validation libraries** (Joi or zod). Mongoose checks data at the end. A validator is a guard at the front door who checks before anyone gets inside.
- **Automated tests** (Jest + Supertest). A robot that runs your Thunder Client checks for you every time.

### Security topics, a good "I know what's next" answer
- **Refresh tokens.** The wristband lasts 1 day. A short-lived one (15 min) plus a long-lived "membership card" that fetches new wristbands limits the damage if one is stolen.
- **Where to keep the token.** `localStorage` (what you use) is easy, but any malicious script on the page can read it (**XSS**). An **httpOnly cookie** can't be read by scripts, but then you must defend against **CSRF** (another site tricking your browser into sending the cookie).
- **Rate limiting.** A guard who says "5 wrong passwords, wait 10 minutes", which stops guessing attacks.
- **Helmet.** One package that adds protective headers.
- **Password reset and email verification.**
- **Audit logs.** A CCTV record of who changed what.
- **Restrict CORS and the Atlas IP list** to your real domains before going live. Right now both are open to everyone, which is only OK for practice.

### Frontend topics not yet covered
- **Forms in depth:** controlled inputs (React owns the value). You have used them, but the concept needs a name for the interview.
- **Lists and `key`:** React needs a unique tag on each list item to track it, like a name tag on each guest.
- **Lifting state up:** when two components need the same data, move the whiteboard to their common parent.
- **`useMemo`, `useCallback`, `React.memo`:** tools that stop needless redrawing. Know what they are for. You don't need to use them yet.
- **Custom hooks** (reusable `useSomething` functions), **error boundaries**, **loading states**.
- **Environment variable for the API URL.** Right now `http://localhost:3000` is typed into [api.js](frontend/src/api.js). Online it must come from a setting (`import.meta.env.VITE_API_URL`).

### Professional habits
- **Git and GitHub.** Git is a save-game system for code. Commit = a save point. Push = back it up online. Never push `.env`.
- **README.** The front door of your repo: what it is, how to run it, a screenshot.
- **Deployment.** Backend on a host like Render, frontend on Vercel or Netlify, secrets set in the host's settings.
- **Mock interview.** Practise answering out loud.

### DSA (from your CLAUDE.md plan)
Day 1 is Array, 8 problems (Easy first). Arrays, hash maps and two pointers also show up in MERN interviews.

---

## 5. Interview questions, with simple answers

**Explain your project.**
"A lead management CRM. Staff log in, the server gives them a JWT, and middleware checks the token and role on every request. Admin manages staff and can delete. Manager and Admin see all leads and assign them. Employees only see leads assigned to them. The backend is Express and Mongoose on MongoDB Atlas, and the frontend is React with Router and Context."

**JWT or sessions?** JWT needs no storage on the server, so it's easy to scale (wristband, no guest list). The trade-off is that you can't cancel one early without extra work.

**Why hash instead of encrypt passwords?** Encrypted data can be decrypted. A hash cannot be reversed, so a database leak doesn't reveal passwords. bcrypt adds salt and is slow on purpose.

**Is hiding the Delete button enough?** No. The backend checks the role. The button is only for convenience.

**401 vs 403?** 401 = not logged in. 403 = logged in, not allowed.

**What is middleware?** A function in the middle of the request path that can read, change, or stop it. Mine does token and role checks.

**What is CORS?** A browser rule that blocks reading from another origin unless the server allows it. In production I'd allow only my own frontend domain.

**What does `await` do?** Pauses that function until the promise finishes, without blocking the rest of the server.

**What does `useEffect` with `[]` do?** Runs once after the first render. I use it to fetch the leads.

**What is the virtual DOM?** A lightweight copy of the page that React compares before and after a change, so it only updates what changed.

**What would you improve?** Refresh tokens, an httpOnly cookie, request validation, rate limiting, automated tests, and deployment with a restricted CORS.

---

## 6. Shortcuts in this project (be ready to name them)
- `cors()` is open to all, and Atlas allows every IP. Fine for learning, not for production.
- No automated tests.
- Only the Admin role was tested in the browser.
- Leads created before the assignment fields existed have no owner, so Employees can't see them.
- The API URL is hard-coded in the frontend.

## 7. How to run
```
cd backend
node --watch server.js

cd frontend
npm run dev
```
Open the localhost address Vite prints. `backend/.env` needs `MONGO_URI` and `JWT_SECRET`.

## 8. Progress note (paste into a new chat)

> Day 1 of 15 (MERN crash course for an intern interview on 18 Dec, 11 AM). Built: Express backend with Mongoose (Lead, Staff), CRUD, bcrypt and JWT login, role middleware (Admin/Manager/Employee), search/filter/pagination, dashboard counts, plus a React (Vite, Router, Context) frontend written by Claude. Needed help with: DNS SRV and `.env` errors, empty route bodies, URL typos, JWT concept (the server does not store it), event loop order, closures. To re-solve in 2-3 days: event loop output questions, closure counter, writing DELETE and PATCH routes from scratch. Not yet done: Manager/Employee testing, GitHub and README, deployment, JS fundamentals, DSA Day 1 (Array, 8 problems).
