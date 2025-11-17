// api/generate-token.js - Vercel Serverless Function
const jwt = require('jsonwebtoken');

// Helper function to exchange JWT for Access Token
async function exchangeJWTForAccessToken(jwtToken) {
    try {
        const response = await fetch('https://webexapis.com/v1/jwt/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ jwt: jwtToken })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        return data.token;
    } catch (error) {
        console.error('Error exchanging JWT:', error);
        throw error;
    }
}

// Main handler function
export default async function handler(req, res) {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    // Handle preflight requests
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }
    
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }
    
    try {
        const { guestName, guestEmail } = req.body;
        
        if (!guestName) {
            return res.status(400).json({ 
                success: false,
                error: 'Guest name is required' 
            });
        }
        
        // Get credentials from environment variables
        const GUEST_ISSUER_ID = process.env.GUEST_ISSUER_ID;
        const GUEST_SHARED_SECRET = process.env.GUEST_SHARED_SECRET;
        
        if (!GUEST_ISSUER_ID || !GUEST_SHARED_SECRET) {
            return res.status(500).json({ 
                success: false,
                error: 'Server configuration error' 
            });
        }
        
        // 1. Generate JWT
        const payload = {
            sub: guestName,
            name: guestName,
            iss: GUEST_ISSUER_ID,
            exp: Math.floor(Date.now() / 1000) + (60 * 60) // 1 hour
        };
        
        const jwtToken = jwt.sign(
            payload, 
            Buffer.from(GUEST_SHARED_SECRET, 'base64'),
            { algorithm: 'HS256' }
        );
        
        // 2. Exchange JWT for Access Token
        const accessToken = await exchangeJWTForAccessToken(jwtToken);
        
        // 3. Return success response
        return res.status(200).json({
            success: true,
            accessToken: accessToken,
            expiresIn: 3600,
            guestName: guestName
        });
        
    } catch (error) {
        console.error('Error:', error);
        return res.status(500).json({ 
            success: false,
            error: 'Failed to generate access token',
            details: error.message 
        });
    }
}