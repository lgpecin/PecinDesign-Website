import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import "@/components/admin/admin.css";
import DashboardLayout, { type AdminSection } from "@/components/admin/DashboardLayout";
import ProjectsSection from "@/components/admin/ProjectsSection";

const Admin = () => {
  const [currentSection, setCurrentSection] = useState<AdminSection>("portfolio");

  const { isAdmin, loading, signOut, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.body.classList.add("studio-theme");
    return () => document.body.classList.remove("studio-theme");
  }, []);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    } else if (!loading && user && !isAdmin) {
      navigate("/");
    }
  }, [user, isAdmin, loading, navigate]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#F6F6F2] flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-[#00A859] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <DashboardLayout
      currentSection={currentSection}
      onSectionChange={setCurrentSection}
      onSignOut={handleSignOut}
    >
      <ProjectsSection key={currentSection} activeTab={currentSection} />
    </DashboardLayout>
  );
};

export default Admin;
