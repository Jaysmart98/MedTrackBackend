const { userModel } = require("../model/user.model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const MailVerification = require("../utils/nodemailer");
const cloudinary = require("../utils/cloudinary");

const userSignup = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields are mandatory", status: false });
    }

    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists", status: false });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await userModel.create({
      username,
      email,
      password: hashedPassword,
      verified: false
    });

    const token = jwt.sign(
      { id: user._id, email: user.email }, 
      process.env.JWT_SECRETKEY,
      { expiresIn: "1d" }
    );

    const link = `${process.env.BACKEND_URL}/verify/email/${token}`;

    await MailVerification(email, username, link);

    return res.status(201).json({
      message: "Signup successful, please verify your email",
      status: true
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "User already exists", status: false });
    }
    return res.status(500).json({ message: error.message, status: false });
  }
};

const userLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "All fields are mandatory", status: false });
    }

    const existuser = await userModel.findOne({ email });
    if (!existuser) {
      return res.status(400).json({ message: "Invalid email or password.", status: false });
    }

    const isPasswordMatch = await bcrypt.compare(password, existuser.password);
    if (!isPasswordMatch) {
      return res.status(400).json({ message: "Invalid email or password", status: false });
    }

    if (!existuser.verified) {
      return res.status(400).json({ message: "Email is not verified, check your inbox", status: false });
    }

    const token = await jwt.sign(
      { email: existuser.email, id: existuser._id }, 
      process.env.JWT_SECRETKEY, 
      { expiresIn: "1d" }
    );

    return res.status(200).json({ message: "Login successful", status: true, token });
  } catch (error) {
    return res.status(500).json({ message: error.message, status: false });
  }
};

const verifytoken = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Unauthorized", status: false });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRETKEY);

    return res.status(200).json({ message: "Token verified", status: true, user: decoded });
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token", status: false });
  }
};

const verifyemail = async (req, res) => {
  const frontendUrl = "https://medtrack-liard.vercel.app/email-verified";

  try {
    const { token } = req.params;
    const decoded = jwt.verify(token, process.env.JWT_SECRETKEY);

    // Using the email we added to the token payload in userSignup
    const user = await userModel.findOne({ email: decoded.email });

    if (!user) {
      return res.redirect(`${frontendUrl}?status=failed`);
    }

    if (!user.verified) {
      user.verified = true;
      await user.save();
    }

    return res.redirect(`${frontendUrl}?status=success&email=${user.email}`);

  } catch (error) {
    console.error("Verification Error:", error.message);
    return res.redirect(`${frontendUrl}?status=failed`);
  }
};

const UpdateProfile = async (req, res) => {
  try {
    const { image } = req.body;
    if (!image) {
      return res.status(400).json({ message: "Invalid image", status: false });
    }

    const uploaded = await cloudinary.uploader.upload(image, {
        folder: "medtrack_profiles"
    });

    if (uploaded) {
      const user = await userModel.findByIdAndUpdate(
        req.user._id, // Populated by auth middleware
        { $set: { profilePicture: uploaded.secure_url } },
        { new: true }
      ).select("-password");  // Hide password from frontend

      return res.status(200).json({ message: "Profile image upload successful", status: true, user });
    }
    return res.status(403).json({ message: "Unable to upload image", status: false });
  } catch (error) {
    return res.status(500).json({ message: error.message, status: false });
  }
};


const GetProfile = async (req, res) => {
  try {
    const user = await userModel
      .findById(req.user._id)
      .select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        status: false,
      });
    }

    return res.status(200).json({
      message: "Profile retrieved successfully",
      status: true,
      user,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
      status: false,
    });
  }
};


// Edit username and phone number
const EditProfile = async (req, res) => {
  try {
    const { username, phoneNumber } = req.body;

    if (username === undefined && phoneNumber === undefined) {
      return res.status(400).json({
        message: "No profile information provided",
        status: false,
      });
    }

    const updates = {};

    if (username !== undefined) {
      if (typeof username !== "string" || !username.trim()) {
        return res.status(400).json({
          message: "Username cannot be empty",
          status: false,
        });
      }
      updates.username = username.trim();
    }

    if (phoneNumber !== undefined) {
      updates.phoneNumber = phoneNumber.trim();
    }

    const user = await userModel
      .findByIdAndUpdate(
        req.user._id,
        { $set: updates },
        { new: true, runValidators: true }
      )
      .select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        status: false,
      });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      status: true,
      user,
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message,
      status: false,
    });
  }
};

module.exports = {userSignup,userLogin,verifytoken,verifyemail,UpdateProfile,GetProfile,EditProfile};
