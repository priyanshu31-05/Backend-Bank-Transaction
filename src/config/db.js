require("dotenv").config()
const { default: mongoose } = require("mongoose")

const connectdb = () => {
    mongoose.connect(process.env.MONGODB_URL)
    .then(() => {
        console.log("Connected Mongodb Atlas")
    })
    .catch(err =>{
        console.log("Error connecting to DB")
        process.exit(1)
    })
}

module.exports = connectdb