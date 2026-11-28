const jwt = require("jsonwebtoken");

// Login token check karo
const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  try {
    const token = authHeader.split(" ")[1];
    // Sirf HS256 algorithm wale token maano
    req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    // Purane token (role se pehle wale) -> dobara login karwao
    if (!req.user.role) {
      return res.status(401).json({ message: "Session purana hai, dobara login karein" });
    }
    next();
  } catch {
    res.status(401).json({ message: "Not authorized, invalid token" });
  }
};

// Role check: jaise allow("admin") ya allow("admin", "scanner")
// admin = sab kuch, scanner = sirf QR scan (data dekh/delete nahi kar sakta)
const allow = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ message: "Aapko ye karne ki permission nahi hai" });
    }
    next();
  };
};

module.exports = { protect, allow };
