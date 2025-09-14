// Configuration for different environments
export const config = {
  // Local network IP for testing on phone
  SERVER_URL: process.env.NODE_ENV === 'production' 
    ? 'https://your-production-server.com' 
    : 'http://10.144.1.111:3001', // Your local IP address
  
  // Frontend URL for CORS
  CLIENT_URL: process.env.NODE_ENV === 'production'
    ? 'https://your-production-client.com'
    : 'http://10.144.1.111:3000' // Your local IP address
};

// Instructions:
// 1. Find your computer's IP address (ipconfig on Windows, ifconfig on Mac/Linux)
// 2. Replace 192.168.1.100 with your actual IP address
// 3. Make sure your phone is on the same WiFi network
// 4. Access the game from your phone using: http://YOUR_IP:3000 