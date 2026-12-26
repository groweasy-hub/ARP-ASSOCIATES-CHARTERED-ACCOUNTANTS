const express = require("express");
const Admin = require("../models/Admin");
const { ROLE_NAMES, ROLE_LABELS, ROLE_HIERARCHY } = require("../config/permissions");

// Public, no sign-in: the "Hyderabad Team" on the website's Team page.
// It lists the active employees from the admin panel, so adding, editing,
// deactivating or deleting an employee there updates the website.
// Only a name, a designation and the profile photo are shared, never contact details.
// Super admins are the partners, shown in the page's own Partners section.
const router = express.Router();

// Visitors share one answer for up to 30 seconds, so a busy page doesn't hit the database each time.
const CACHE_MS = 30 * 1000;
let cached = { at: 0, members: null };

const initialsOf = (name) =>
  name
    .split(/\s+/)
    .filter((part) => /^[A-Za-z]/.test(part) && !/^CA\.?$/i.test(part))
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "?";

router.get("/", async (req, res, next) => {
  try {
    if (cached.members && Date.now() - cached.at < CACHE_MS) {
      res.set("Cache-Control", "no-cache");
      return res.json({ success: true, members: cached.members });
    }

    const employees = await Admin.find({ status: "Active", role: { $ne: ROLE_NAMES.SUPER_ADMIN } })
      .select("firstName lastName designation role profileImage dateOfJoining createdAt")
      .lean();

    const rank = (role) => ROLE_HIERARCHY.indexOf(role);
    const joined = (e) => new Date(e.dateOfJoining || e.createdAt || 0).getTime();
    employees.sort((a, b) => rank(b.role) - rank(a.role) || joined(a) - joined(b));

    const members = employees
      .map((e) => {
        const name = `${e.firstName || ""} ${e.lastName || ""}`.replace(/\s+/g, " ").trim();
        return {
          id: String(e._id),
          name,
          role: e.designation || ROLE_LABELS[e.role] || "Team Member",
          initials: initialsOf(name),
          image: /^https:\/\//i.test(e.profileImage || "") ? e.profileImage : "",
        };
      })
      .filter((m) => m.name);

    cached = { at: Date.now(), members };
    res.set("Cache-Control", "no-cache");
    res.json({ success: true, members });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
