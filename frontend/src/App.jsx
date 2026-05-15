import { Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";
import api from "./utils/api.js";

import PublicLayout from "./layouts/PublicLayout.jsx";
import AdminLayout from "./layouts/AdminLayout.jsx";

import Home from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import ServiceDetail from "./pages/ServiceDetail.jsx";
import Portfolio from "./pages/Portfolio.jsx";
import Blog from "./pages/Blog.jsx";
import BlogPost from "./pages/BlogPost.jsx";
import Contact from "./pages/Contact.jsx";
import Quote from "./pages/Quote.jsx";
import Appointment from "./pages/Appointment.jsx";
import Faq from "./pages/Faq.jsx";

import Login from "./pages/admin/Login.jsx";
import Dashboard from "./pages/admin/Dashboard.jsx";
import AdminServices from "./pages/admin/Services.jsx";
import AdminBlog from "./pages/admin/Blog.jsx";
import AdminPortfolio from "./pages/admin/Portfolio.jsx";
import Requests from "./pages/admin/Requests.jsx";
import Recruitment from "./pages/Recruitment.jsx";
import AdminRecruitment from "./pages/admin/AdminRecruitment.jsx";
import Profile from "./pages/admin/Profile.jsx";
import AdminNewsletter from "./pages/admin/AdminNewsletter.jsx";
import Stats from "./pages/admin/Stats.jsx";
import AdminFaq from "./pages/admin/AdminFaq.jsx";

function Tracker() {
  const loc = useLocation();
  useEffect(() => {
    api.post("/stats/visit", { path: loc.pathname, referrer: document.referrer }).catch(() => {});
  }, [loc.pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <Tracker />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/services/:slug" element={<ServiceDetail />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/quote" element={<Quote />} />
          <Route path="/appointment" element={<Appointment />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/recruitment" element={<Recruitment />} />
        </Route>
        <Route path="/admin/login" element={<Login />} />
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<Dashboard />} />
          <Route path="/admin/services" element={<AdminServices />} />
          <Route path="/admin/blog" element={<AdminBlog />} />
          <Route path="/admin/portfolio" element={<AdminPortfolio />} />
          <Route path="/admin/requests" element={<Requests />} />
          <Route path="/admin/recruitment" element={<AdminRecruitment />} />
          <Route path="/admin/profile" element={<Profile />} />
          <Route path="/admin/newsletter" element={<AdminNewsletter />} />
          <Route path="/admin/stats" element={<Stats />} />
          <Route path="/admin/faq" element={<AdminFaq />} />
        </Route>
      </Routes>
    </>
  );
}
