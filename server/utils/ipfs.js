const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
require("dotenv").config();

const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_API_KEY = process.env.PINATA_SECRET_API_KEY;

async function uploadToIPFS(filePath) {
  const url = "https://api.pinata.cloud/pinning/pinFileToIPFS";
  const data = new FormData();
  data.append("file", fs.createReadStream(filePath));

  try {
    const res = await axios.post(url, data, {
      maxBodyLength: Infinity,
      headers: {
        ...data.getHeaders(),
        pinata_api_key: PINATA_API_KEY,
        pinata_secret_api_key: PINATA_SECRET_API_KEY,
      },
    });

    console.log("✅ Uploaded to IPFS successfully!");
    console.log("CID:", res.data.IpfsHash);
    console.log(
      "Gateway URL:",
      `https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}`
    );
  } catch (error) {
    console.error("❌ Upload failed:", error.response?.data || error.message);
  }
}

uploadToIPFS("./example.png"); // thay đường dẫn file của bạn
