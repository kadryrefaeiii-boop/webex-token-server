import express from "express";
import generateTokenHandler from "./api/generate-token.js";

const app = express();
app.use(express.json());

app.post("/api/generate-token", generateTokenHandler);

app.listen(3000, () => console.log("Server running on Render"));
