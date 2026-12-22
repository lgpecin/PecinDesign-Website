import { useState } from "react";
import { Plus } from "lucide-react";
import ProjectList from "./ProjectList";
import ProjectForm from "./ProjectForm";
import CarouselManager from "./CarouselManager";
import DataExportImport from "./DataExportImport";

interface ProjectsSectionProps {
  activeTab: "portfolio" | "carousel";
}

const ProjectsSection = ({ activeTab }: ProjectsSectionProps) => {
  const [showForm, setShowForm] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | undefined>();
  const [refreshKey, setRefreshKey] = useState(0);

  const handleEdit = (projectId: string) => {
    setEditingProjectId(projectId);
    setShowForm(true);
  };

  const handleSuccess = () => {
    setShowForm(false);
    setEditingProjectId(undefined);
    setRefreshKey((prev) => prev + 1);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingProjectId(undefined);
  };

  if (activeTab === "carousel") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111412]">
            Carrossel
          </h1>
          <p className="text-sm text-[#5E6862] mt-1">
            Gerencie as artes exibidas no carrossel animado da página inicial.
          </p>
        </div>
        <CarouselManager />
      </div>
    );
  }

  if (showForm) {
    return (
      <div className="space-y-4">
        <ProjectForm
          projectId={editingProjectId}
          onSuccess={handleSuccess}
          onCancel={handleCancel}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111412]">
            Portfólio
          </h1>
          <p className="text-sm text-[#5E6862] mt-1">
            Gerencie os projetos e materiais exibidos na seção de trabalhos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DataExportImport
            tableName="projects"
            buttonLabel="Projetos"
            onImportSuccess={() => setRefreshKey((prev) => prev + 1)}
          />
          <button
            type="button"
            onClick={() => {
              setEditingProjectId(undefined);
              setShowForm(true);
            }}
            className="studio-press inline-flex items-center gap-1.5 rounded-full bg-[#00A859] hover:bg-[#00924E] text-white text-xs font-semibold px-4 py-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo projeto
          </button>
        </div>
      </div>

      <ProjectList onEdit={handleEdit} refresh={refreshKey} />
    </div>
  );
};

export default ProjectsSection;
