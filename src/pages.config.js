/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import AcessoAdmin from './pages/AcessoAdmin';
import AcessoClinica from './pages/AcessoClinica';
import AcessoPaciente from './pages/AcessoPaciente';
import AcessoProfissional from './pages/AcessoProfissional';
import AcessoRecepcao from './pages/AcessoRecepcao';
import Acompanhamentos from './pages/Acompanhamentos';
import AdminAcompanhamentos from './pages/AdminAcompanhamentos';
import AdminAtestados from './pages/AdminAtestados';
import AdminClinics from './pages/AdminClinics';
import AdminConvenios from './pages/AdminConvenios';
import AdminHistorico from './pages/AdminHistorico';
import AdminProcedimentos from './pages/AdminProcedimentos';
import AdminProfissionais from './pages/AdminProfissionais';
import AdminReceitas from './pages/AdminReceitas';
import AdminRelatorios from './pages/AdminRelatorios';
import AdminSettings from './pages/AdminSettings';
import AdminUsuarios from './pages/AdminUsuarios';
import Appointments from './pages/Appointments';
import Atendimento from './pages/Atendimento';
import Atendimentos from './pages/Atendimentos';
import Atestados from './pages/Atestados';
import CadastroPaciente from './pages/CadastroPaciente';
import CadastroProfissionalSaude from './pages/CadastroProfissionalSaude';
import CadastroTipo from './pages/CadastroTipo';
import ClinicConvenios from './pages/ClinicConvenios';
import ClinicDashboard from './pages/ClinicDashboard';
import ClinicUsuarios from './pages/ClinicUsuarios';
import Dashboard from './pages/Dashboard';
import DashboardRecepcao from './pages/DashboardRecepcao';
import Evolucoes from './pages/Evolucoes';
import Faturamento from './pages/Faturamento';
import Financeiro from './pages/Financeiro';
import Home from './pages/Home';
import ModelosAnamnese from './pages/ModelosAnamnese';
import Pacotes from './pages/Pacotes';
import PatientAppointments from './pages/PatientAppointments';
import PatientAtestados from './pages/PatientAtestados';
import PatientDashboard from './pages/PatientDashboard';
import PatientReceitas from './pages/PatientReceitas';
import Patients from './pages/Patients';
import Produtos from './pages/Produtos';
import ProfessionalAcompanhamentos from './pages/ProfessionalAcompanhamentos';
import ProfessionalAgenda from './pages/ProfessionalAgenda';
import ProfessionalAtendimentos from './pages/ProfessionalAtendimentos';
import ProfessionalAtestados from './pages/ProfessionalAtestados';
import ProfessionalClinicas from './pages/ProfessionalClinicas';
import ProfessionalComissoes from './pages/ProfessionalComissoes';
import ProfessionalDashboard from './pages/ProfessionalDashboard';
import ProfessionalEvolucoes from './pages/ProfessionalEvolucoes';
import ProfessionalModelos from './pages/ProfessionalModelos';
import ProfessionalReceitas from './pages/ProfessionalReceitas';
import Professionals from './pages/Professionals';
import ProfissionalComissoes from './pages/ProfissionalComissoes';
import Receitas from './pages/Receitas';
import RecepPacientes from './pages/RecepPacientes';
import RecepProdutos from './pages/RecepProdutos';
import Recepcao from './pages/Recepcao';
import RecepcionistaDashboard from './pages/RecepcionistaDashboard';
import RelatorioComissoes from './pages/RelatorioComissoes';
import Services from './pages/Services';
import __Layout from './Layout.jsx';


export const PAGES = {
    "AcessoAdmin": AcessoAdmin,
    "AcessoClinica": AcessoClinica,
    "AcessoPaciente": AcessoPaciente,
    "AcessoProfissional": AcessoProfissional,
    "AcessoRecepcao": AcessoRecepcao,
    "Acompanhamentos": Acompanhamentos,
    "AdminAcompanhamentos": AdminAcompanhamentos,
    "AdminAtestados": AdminAtestados,
    "AdminClinics": AdminClinics,
    "AdminConvenios": AdminConvenios,
    "AdminHistorico": AdminHistorico,
    "AdminProcedimentos": AdminProcedimentos,
    "AdminProfissionais": AdminProfissionais,
    "AdminReceitas": AdminReceitas,
    "AdminRelatorios": AdminRelatorios,
    "AdminSettings": AdminSettings,
    "AdminUsuarios": AdminUsuarios,
    "Appointments": Appointments,
    "Atendimento": Atendimento,
    "Atendimentos": Atendimentos,
    "Atestados": Atestados,
    "CadastroPaciente": CadastroPaciente,
    "CadastroProfissionalSaude": CadastroProfissionalSaude,
    "CadastroTipo": CadastroTipo,
    "ClinicConvenios": ClinicConvenios,
    "ClinicDashboard": ClinicDashboard,
    "ClinicUsuarios": ClinicUsuarios,
    "Dashboard": Dashboard,
    "DashboardRecepcao": DashboardRecepcao,
    "Evolucoes": Evolucoes,
    "Faturamento": Faturamento,
    "Financeiro": Financeiro,
    "Home": Home,
    "ModelosAnamnese": ModelosAnamnese,
    "Pacotes": Pacotes,
    "PatientAppointments": PatientAppointments,
    "PatientAtestados": PatientAtestados,
    "PatientDashboard": PatientDashboard,
    "PatientReceitas": PatientReceitas,
    "Patients": Patients,
    "Produtos": Produtos,
    "ProfessionalAcompanhamentos": ProfessionalAcompanhamentos,
    "ProfessionalAgenda": ProfessionalAgenda,
    "ProfessionalAtendimentos": ProfessionalAtendimentos,
    "ProfessionalAtestados": ProfessionalAtestados,
    "ProfessionalClinicas": ProfessionalClinicas,
    "ProfessionalComissoes": ProfessionalComissoes,
    "ProfessionalDashboard": ProfessionalDashboard,
    "ProfessionalEvolucoes": ProfessionalEvolucoes,
    "ProfessionalModelos": ProfessionalModelos,
    "ProfessionalReceitas": ProfessionalReceitas,
    "Professionals": Professionals,
    "ProfissionalComissoes": ProfissionalComissoes,
    "Receitas": Receitas,
    "RecepPacientes": RecepPacientes,
    "RecepProdutos": RecepProdutos,
    "Recepcao": Recepcao,
    "RecepcionistaDashboard": RecepcionistaDashboard,
    "RelatorioComissoes": RelatorioComissoes,
    "Services": Services,
}

export const pagesConfig = {
    mainPage: "AcessoAdmin",
    Pages: PAGES,
    Layout: __Layout,
};