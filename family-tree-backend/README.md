# Family Tree Backend

This is the backend server for the Family Tree application. It provides APIs for creating, retrieving, updating, and deleting family trees.

## Technologies Used

- Node.js
- Express.js
- MongoDB
- Mongoose

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas account)

## Installation

1. Clone the repository or navigate to the backend directory:

```bash
cd family-tree-backend
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file in the root directory with the following variables (or use the existing one):

```
MONGODB_URI=mongodb://localhost:27017/family-tree
PORT=5000
NODE_ENV=development
```

Note: For production, you can use MongoDB Atlas by replacing the MONGODB_URI with your Atlas connection string.

## Running the Server

### Development Mode

```bash
npm run dev
```

This will start the server with nodemon, which automatically restarts when you make changes.

### Production Mode

```bash
npm start
```

## API Endpoints

### Trees

- `GET /api/trees` - Get all trees
- `GET /api/trees/:id` - Get a single tree by ID
- `POST /api/trees` - Create a new tree
- `PUT /api/trees/:id` - Update a tree
- `DELETE /api/trees/:id` - Delete a tree

### Family Members

- `POST /api/trees/:id/members` - Add a family member to a tree
- `PUT /api/trees/:id/members/:memberName` - Update a family member in a tree

## Deployment

### Deploying to Render.com (Free Tier)

1. Create a new Web Service on Render.com
2. Connect your GitHub repository
3. Set the following:
   - Build Command: `npm install`
   - Start Command: `npm start`
4. Add the environment variables (MONGODB_URI, PORT, NODE_ENV)
5. Deploy

### Deploying to Heroku

1. Create a Heroku account and install the Heroku CLI
2. Login to Heroku CLI: `heroku login`
3. Create a new Heroku app: `heroku create your-app-name`
4. Add MongoDB addon or set your MongoDB Atlas URI: `heroku config:set MONGODB_URI=your_mongodb_uri`
5. Push to Heroku: `git push heroku main`

## Database

The application uses MongoDB to store family tree data. The schema is designed to efficiently store hierarchical family tree data while maintaining relationships between family members.

### MongoDB Atlas (Cloud Database)

For easy deployment, you can use MongoDB Atlas:

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a new cluster
3. Create a database user
4. Get your connection string and update the MONGODB_URI in your .env file

## Troubleshooting

- If you encounter CORS issues, ensure the frontend URL is correctly set up in the CORS middleware
- For MongoDB connection issues, verify your connection string and network access settings
- Check the console logs for detailed error messages