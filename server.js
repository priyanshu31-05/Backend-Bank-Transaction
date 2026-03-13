const mongoose = require('mongoose')
const app = require('./src/app')
const connectdb = require('./src/config/db')
const PORT = 3000

const startServer = async () => {
    try {
        await connectdb();
        
        app.listen(PORT,() => {
            console.log(`server is running on port ${PORT}`)
        })
    } catch (error) {
        console.error("Failed to start server:", error.message);
        process.exit(1);
    }
}
 startServer()
