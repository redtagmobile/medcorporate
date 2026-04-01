-- =============================================================================
-- MedCorporate — schema relacional completo (derivado dos CSV em /database)
-- Execute no Supabase: SQL Editor → New query → colar → Run
--
-- Remove tabelas antigas (incl. modelo payload jsonb) em ordem de dependência.
-- Ajuste políticas RLS antes de produção (abaixo há políticas permissivas só para dev).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Extensões
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Função + trigger updated_date
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION medcorporate_touch_updated_date()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_date = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------------
-- DROP (filhos primeiro)
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS access_logs CASCADE;
DROP TABLE IF EXISTS convenio_servicos CASCADE;
DROP TABLE IF EXISTS servicos_vinculados CASCADE;
DROP TABLE IF EXISTS profissional_comissoes CASCADE;
DROP TABLE IF EXISTS atestados CASCADE;
DROP TABLE IF EXISTS receitas CASCADE;
DROP TABLE IF EXISTS evolucoes CASCADE;
DROP TABLE IF EXISTS atendimentos CASCADE;
DROP TABLE IF EXISTS acompanhamentos CASCADE;
DROP TABLE IF EXISTS appointments CASCADE;
DROP TABLE IF EXISTS pacote_pacientes CASCADE;
DROP TABLE IF EXISTS pacotes CASCADE;
DROP TABLE IF EXISTS anamnese_models CASCADE;
DROP TABLE IF EXISTS produtos CASCADE;
DROP TABLE IF EXISTS contas_receber CASCADE;
DROP TABLE IF EXISTS contas_pagar CASCADE;
DROP TABLE IF EXISTS convenio_clinicas CASCADE;
DROP TABLE IF EXISTS prontuarios CASCADE;
DROP TABLE IF EXISTS services CASCADE;
DROP TABLE IF EXISTS convenio_empresas CASCADE;
DROP TABLE IF EXISTS patients CASCADE;
DROP TABLE IF EXISTS clinic_users CASCADE;
DROP TABLE IF EXISTS professionals CASCADE;
DROP TABLE IF EXISTS clinics CASCADE;
DROP TABLE IF EXISTS app_users CASCADE;
DROP TABLE IF EXISTS admins CASCADE;

-- ---------------------------------------------------------------------------
-- Núcleo: usuários admin / app + clínicas
-- ---------------------------------------------------------------------------
CREATE TABLE admins (
  id                    TEXT PRIMARY KEY,
  password              TEXT,
  full_name             TEXT,
  email                 TEXT,
  last_login            TIMESTAMPTZ,
  status                TEXT,
  created_date          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date          TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id         TEXT,
  is_sample             BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE app_users (
  id                    TEXT PRIMARY KEY,
  password              TEXT,
  full_name             TEXT,
  email                 TEXT,
  last_login            TIMESTAMPTZ,
  role                  TEXT,
  status                TEXT,
  created_date          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date          TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id         TEXT,
  is_sample             BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE clinics (
  id                      TEXT PRIMARY KEY,
  notes                   TEXT,
  city                    TEXT,
  address_complement      TEXT,
  phone2                  TEXT,
  cnpj                    TEXT,
  admin_email             TEXT,
  zip_code                TEXT,
  next_payment_date       TIMESTAMPTZ,
  credentialing_date      DATE,
  state_name              TEXT,
  subscription_start_date DATE,
  subscription_status     TEXT,
  nickname                TEXT,
  photo_url               TEXT,
  billing_cycle           TEXT,
  email                   TEXT,
  payment_method          TEXT,
  auto_renewal            BOOLEAN,
  monthly_price           NUMERIC(14,2),
  address                 TEXT,
  admin_user_id           TEXT REFERENCES app_users(id) ON DELETE SET NULL,
  contract_url            TEXT,
  subscription_plan       TEXT,
  address_number          TEXT,
  admin_full_name         TEXT,
  subscription_end_date   DATE,
  instagram_url           TEXT,
  website_url             TEXT,
  phone                   TEXT,
  name                    TEXT,
  state_abbr              TEXT,
  documents_url           TEXT,
  neighborhood            TEXT,
  status                  TEXT,
  created_date            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date            TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id           TEXT,
  is_sample               BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE professionals (
  id                      TEXT PRIMARY KEY,
  specialty               TEXT,
  registration_status     TEXT,
  max_patients_per_day    INTEGER,
  password                TEXT,
  documentos              JSONB DEFAULT '[]'::jsonb,
  signature_url           TEXT,
  professional_percentage NUMERIC(14,4),
  cpf                     TEXT,
  photo_url               TEXT,
  email                   TEXT,
  crm                     TEXT,
  address                 TEXT,
  valor_prestador         NUMERIC(14,2),
  commission_percentage   NUMERIC(14,4),
  last_login              TIMESTAMPTZ,
  categorias              JSONB DEFAULT '[]'::jsonb,
  services                JSONB DEFAULT '[]'::jsonb,
  clinica_origem_id       TEXT REFERENCES clinics(id) ON DELETE SET NULL,
  full_name               TEXT,
  user_category           TEXT,
  phone                   TEXT,
  clinic_ids              JSONB DEFAULT '[]'::jsonb,
  conselho_profissional   TEXT,
  work_hours              TEXT,
  status                  TEXT,
  created_date            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date            TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id           TEXT,
  is_sample               BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE clinic_users (
  id              TEXT PRIMARY KEY,
  password        TEXT,
  full_name       TEXT,
  role            TEXT,
  user_category   TEXT,
  last_login      TIMESTAMPTZ,
  clinic_id       TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  email           TEXT,
  status          TEXT,
  created_date    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id   TEXT,
  is_sample       BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE patients (
  id                 TEXT PRIMARY KEY,
  address            JSONB,
  gender             TEXT,
  birth_date         DATE,
  medical_notes      TEXT,
  password           TEXT,
  full_name          TEXT,
  phone              TEXT,
  cpf                TEXT,
  clinic_id          TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  email              TEXT,
  whatsapp_number    TEXT,
  emergency_contact  JSONB,
  status             TEXT,
  created_date       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date       TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id      TEXT,
  is_sample          BOOLEAN NOT NULL DEFAULT false
);

-- ---------------------------------------------------------------------------
-- Convênios, serviços, pacotes
-- ---------------------------------------------------------------------------
CREATE TABLE convenio_empresas (
  id                 TEXT PRIMARY KEY,
  tipo_desconto      TEXT,
  valor_desconto     NUMERIC(14,4),
  ativo              BOOLEAN DEFAULT true,
  clinicas_parceiras JSONB DEFAULT '[]'::jsonb,
  contato_empresa    TEXT,
  aprovado_por       TEXT,
  nome_empresa       TEXT,
  descricao          TEXT,
  data_solicitacao   DATE,
  nome_convenio      TEXT,
  motivo_recusa      TEXT,
  regras             TEXT,
  clinica_id         TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  clinica_ids        JSONB DEFAULT '[]'::jsonb,
  cnpj_empresa       TEXT,
  data_aprovacao     DATE,
  status             TEXT,
  created_date       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date       TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id      TEXT,
  is_sample          BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE services (
  id                  TEXT PRIMARY KEY,
  obs                 TEXT,
  specialty           TEXT,
  classe              TEXT,
  is_particular       BOOLEAN DEFAULT false,
  valor_prestador     NUMERIC(14,2),
  categoria           TEXT,
  professionals       JSONB DEFAULT '[]'::jsonb,
  price_med_corporate NUMERIC(14,2),
  description         TEXT,
  valor_total         NUMERIC(14,2),
  duration_minutes    INTEGER DEFAULT 0,
  price               NUMERIC(14,2),
  name                TEXT,
  clinic_id           TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  valor_clinica       NUMERIC(14,2),
  status              TEXT,
  created_date        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id       TEXT,
  is_sample           BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE convenio_servicos (
  id              TEXT PRIMARY KEY,
  valor_total     NUMERIC(14,2),
  clinica_id      TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  valor_prestador NUMERIC(14,2),
  convenio_id     TEXT NOT NULL REFERENCES convenio_empresas(id) ON DELETE CASCADE,
  valor_clinica   NUMERIC(14,2),
  service_id      TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  created_date    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id   TEXT,
  is_sample       BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE servicos_vinculados (
  id          TEXT PRIMARY KEY,
  clinic_id   TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  id_origem   TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  id_destino  TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  created_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id TEXT,
  is_sample   BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE pacotes (
  id              TEXT PRIMARY KEY,
  sessions_count  INTEGER,
  price           NUMERIC(14,2),
  service_id      TEXT REFERENCES services(id) ON DELETE SET NULL,
  name            TEXT,
  description     TEXT,
  validity_days   INTEGER,
  clinic_id       TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  status          TEXT,
  created_date    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id   TEXT,
  is_sample       BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE pacote_pacientes (
  id               TEXT PRIMARY KEY,
  used_sessions    INTEGER DEFAULT 0,
  notes            TEXT,
  patient_id       TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  payment_status   TEXT,
  pacote_id        TEXT NOT NULL REFERENCES pacotes(id) ON DELETE CASCADE,
  purchase_date    TIMESTAMPTZ,
  expiration_date  TIMESTAMPTZ,
  clinic_id        TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  total_sessions   INTEGER,
  status           TEXT,
  created_date     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date     TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id    TEXT,
  is_sample        BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE profissional_comissoes (
  id              TEXT PRIMARY KEY,
  data_inicio     DATE,
  observacoes     TEXT,
  ativo           BOOLEAN DEFAULT true,
  data_fim        DATE,
  valor_comissao  NUMERIC(14,2),
  tipo_comissao   TEXT,
  clinic_id       TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  professional_id TEXT NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  created_date    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id   TEXT,
  is_sample       BOOLEAN NOT NULL DEFAULT false
);

-- ---------------------------------------------------------------------------
-- Agendamentos e atendimento clínico
-- ---------------------------------------------------------------------------
CREATE TABLE appointments (
  id                  TEXT PRIMARY KEY,
  appointment_time    TEXT,
  notes               TEXT,
  total_price         NUMERIC(14,2),
  categoria           TEXT,
  payment_status      TEXT,
  appointment_date    DATE,
  professional_id     TEXT REFERENCES professionals(id) ON DELETE SET NULL,
  products            JSONB DEFAULT '[]'::jsonb,
  pacote_paciente_id  TEXT REFERENCES pacote_pacientes(id) ON DELETE SET NULL,
  patient_id          TEXT REFERENCES patients(id) ON DELETE SET NULL,
  convenio_id         TEXT REFERENCES convenio_empresas(id) ON DELETE SET NULL,
  service_id          TEXT REFERENCES services(id) ON DELETE SET NULL,
  price_type          TEXT,
  clinic_id           TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  payment_method      TEXT,
  status              TEXT,
  created_date        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id       TEXT,
  is_sample           BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE anamnese_models (
  id            TEXT PRIMARY KEY,
  specialty     TEXT,
  is_active     BOOLEAN DEFAULT true,
  name          TEXT,
  description   TEXT,
  clinic_id     TEXT REFERENCES clinics(id) ON DELETE CASCADE,
  created_by    TEXT,
  sections      JSONB DEFAULT '[]'::jsonb,
  created_date  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date  TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id TEXT,
  is_sample     BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE atendimentos (
  id                    TEXT PRIMARY KEY,
  treatment             TEXT,
  custom_questions      JSONB DEFAULT '[]'::jsonb,
  attachments           JSONB DEFAULT '[]'::jsonb,
  notes                 TEXT,
  next_appointment      TEXT,
  appointment_id        TEXT REFERENCES appointments(id) ON DELETE SET NULL,
  diagnosis             TEXT,
  attendance_date       TIMESTAMPTZ,
  recommendations       TEXT,
  professional_id       TEXT REFERENCES professionals(id) ON DELETE SET NULL,
  symptoms              TEXT,
  physical_examination  TEXT,
  categoria_profissional TEXT,
  duration_minutes      INTEGER,
  patient_id            TEXT REFERENCES patients(id) ON DELETE SET NULL,
  chief_complaint       TEXT,
  service_id            TEXT REFERENCES services(id) ON DELETE SET NULL,
  anamnese_model_id     TEXT REFERENCES anamnese_models(id) ON DELETE SET NULL,
  clinic_id             TEXT REFERENCES clinics(id) ON DELETE CASCADE,
  status                TEXT,
  created_date          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date          TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id         TEXT,
  is_sample             BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE atestados (
  id                        TEXT PRIMARY KEY,
  end_date                  DATE,
  reason                    TEXT,
  edit_history              JSONB DEFAULT '[]'::jsonb,
  companion_relationship    TEXT,
  notes                     TEXT,
  appointment_id            TEXT REFERENCES appointments(id) ON DELETE SET NULL,
  pdf_url                   TEXT,
  companion_name            TEXT,
  atendimento_id            TEXT REFERENCES atendimentos(id) ON DELETE SET NULL,
  attest_type               TEXT,
  title                     TEXT,
  professional_id           TEXT REFERENCES professionals(id) ON DELETE SET NULL,
  is_signed                 BOOLEAN DEFAULT false,
  issue_date                TIMESTAMPTZ,
  additional_observations   TEXT,
  patient_id                TEXT REFERENCES patients(id) ON DELETE SET NULL,
  signature_data            TEXT,
  signed_at                 TIMESTAMPTZ,
  rest_days                 INTEGER,
  clinic_id                 TEXT REFERENCES clinics(id) ON DELETE CASCADE,
  cid_code                  TEXT,
  start_date                DATE,
  status                    TEXT,
  created_date              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date              TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id             TEXT,
  is_sample                 BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE receitas (
  id                    TEXT PRIMARY KEY,
  notes                 TEXT,
  appointment_id        TEXT REFERENCES appointments(id) ON DELETE SET NULL,
  diagnosis             TEXT,
  general_instructions  TEXT,
  atendimento_id        TEXT REFERENCES atendimentos(id) ON DELETE SET NULL,
  prescription_date     DATE,
  shared_with_patient   BOOLEAN DEFAULT false,
  professional_id       TEXT REFERENCES professionals(id) ON DELETE SET NULL,
  is_signed             BOOLEAN DEFAULT false,
  patient_id            TEXT REFERENCES patients(id) ON DELETE SET NULL,
  shared_at             TIMESTAMPTZ,
  medications           JSONB DEFAULT '[]'::jsonb,
  signature_data        TEXT,
  signed_at             TIMESTAMPTZ,
  clinic_id             TEXT REFERENCES clinics(id) ON DELETE CASCADE,
  status                TEXT,
  created_date          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date          TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id         TEXT,
  is_sample             BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE evolucoes (
  id                    TEXT PRIMARY KEY,
  categoria_profissional TEXT,
  attachments           JSONB DEFAULT '[]'::jsonb,
  patient_id            TEXT REFERENCES patients(id) ON DELETE CASCADE,
  appointment_id        TEXT REFERENCES appointments(id) ON DELETE SET NULL,
  evolution_date        TIMESTAMPTZ,
  atendimento_id        TEXT REFERENCES atendimentos(id) ON DELETE SET NULL,
  title                 TEXT,
  clinic_id             TEXT REFERENCES clinics(id) ON DELETE CASCADE,
  professional_id       TEXT REFERENCES professionals(id) ON DELETE SET NULL,
  content               TEXT,
  status                TEXT,
  created_date          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date          TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id         TEXT,
  is_sample             BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE acompanhamentos (
  id                   TEXT PRIMARY KEY,
  data_inicio          TIMESTAMPTZ,
  data_criacao         TIMESTAMPTZ,
  patient_id           TEXT REFERENCES patients(id) ON DELETE CASCADE,
  data_finalizacao     TIMESTAMPTZ,
  historico            JSONB DEFAULT '[]'::jsonb,
  observacao_clinica   TEXT,
  evolucao_profissional TEXT,
  clinic_id            TEXT REFERENCES clinics(id) ON DELETE CASCADE,
  professional_id      TEXT REFERENCES professionals(id) ON DELETE SET NULL,
  status               TEXT,
  created_date         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date         TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id        TEXT,
  is_sample            BOOLEAN NOT NULL DEFAULT false
);

-- ---------------------------------------------------------------------------
-- Financeiro, estoque, log, parcerias (CSV extras)
-- ---------------------------------------------------------------------------
CREATE TABLE produtos (
  id              TEXT PRIMARY KEY,
  cost            NUMERIC(14,2),
  notes           TEXT,
  price           NUMERIC(14,2),
  supplier        TEXT,
  name            TEXT,
  description     TEXT,
  min_stock       INTEGER,
  category        TEXT,
  stock_quantity  INTEGER,
  clinic_id       TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  barcode         TEXT,
  status          TEXT,
  created_date    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id   TEXT,
  is_sample       BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE contas_pagar (
  id               TEXT PRIMARY KEY,
  amount           NUMERIC(14,2),
  notes            TEXT,
  attachments      JSONB DEFAULT '[]'::jsonb,
  due_date         TIMESTAMPTZ,
  description      TEXT,
  supplier         TEXT,
  recurrence_type  TEXT,
  category         TEXT,
  clinic_id        TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  recurrent        BOOLEAN DEFAULT false,
  payment_date     TIMESTAMPTZ,
  payment_method   TEXT,
  status           TEXT,
  created_date     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date     TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id    TEXT,
  is_sample        BOOLEAN NOT NULL DEFAULT false
);

-- CSV vazio no repositório; colunas alinhadas ao app (ContaReceberForm + IniciarAtendimentoModal)
CREATE TABLE contas_receber (
  id               TEXT PRIMARY KEY,
  clinic_id        TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  patient_id       TEXT REFERENCES patients(id) ON DELETE SET NULL,
  appointment_id   TEXT REFERENCES appointments(id) ON DELETE SET NULL,
  description      TEXT,
  category         TEXT,
  amount           NUMERIC(14,2),
  due_date         DATE,
  payment_date     DATE,
  payment_method   TEXT,
  status           TEXT,
  notes            TEXT,
  created_date     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date     TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id    TEXT,
  is_sample        BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE access_logs (
  id             TEXT PRIMARY KEY,
  recurso_id     TEXT,
  ip_origem      TEXT,
  clinica_origem TEXT,
  conveniado     BOOLEAN DEFAULT false,
  tipo_recurso   TEXT,
  motivo_negacao TEXT,
  usuario_id     TEXT,
  clinic_id      TEXT REFERENCES clinics(id) ON DELETE SET NULL,
  acao           TEXT,
  nivel_acesso   TEXT,
  detalhes       TEXT,
  status         TEXT,
  timestamp      TIMESTAMPTZ,
  created_date   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date   TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id  TEXT,
  is_sample      BOOLEAN NOT NULL DEFAULT false
);

-- Parceria / compartilhamento entre clínicas (ConvenioClinicas_export.csv)
CREATE TABLE convenio_clinicas (
  id                       TEXT PRIMARY KEY,
  data_inicio              DATE,
  compartilha_profissionais BOOLEAN DEFAULT false,
  clinica_destino_id       TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  nivel_prontuarios        TEXT,
  compartilha_servicos     BOOLEAN DEFAULT false,
  notas                    TEXT,
  nivel_servicos           TEXT,
  compartilha_pacientes    BOOLEAN DEFAULT false,
  clinica_origem_id        TEXT NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  descricao                TEXT,
  data_fim                 DATE,
  nivel_profissionais      TEXT,
  compartilha_prontuarios  BOOLEAN DEFAULT false,
  nivel_pacientes          TEXT,
  status                   TEXT,
  created_date             TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date             TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id            TEXT,
  is_sample                BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT convenio_clinicas_origem_destino_diferentes
    CHECK (clinica_origem_id <> clinica_destino_id)
);

-- Prontuário (Prontuario_export.csv) — entidade adicional além do app atual
CREATE TABLE prontuarios (
  id                    TEXT PRIMARY KEY,
  profissional_id       TEXT REFERENCES professionals(id) ON DELETE SET NULL,
  recomendacoes         TEXT,
  anexos                JSONB DEFAULT '[]'::jsonb,
  servico_id            TEXT REFERENCES services(id) ON DELETE SET NULL,
  sintomas              TEXT,
  exame_fisico          TEXT,
  data_atendimento      TIMESTAMPTZ,
  observacoes           TEXT,
  categoria_profissional TEXT,
  queixa_principal      TEXT,
  diagnostico           TEXT,
  proxima_consulta      TEXT,
  paciente_id           TEXT REFERENCES patients(id) ON DELETE CASCADE,
  clinica_id            TEXT REFERENCES clinics(id) ON DELETE CASCADE,
  tratamento            TEXT,
  status                TEXT,
  created_date          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_date          TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id         TEXT,
  is_sample             BOOLEAN NOT NULL DEFAULT false
);

-- ---------------------------------------------------------------------------
-- Triggers updated_date em todas as tabelas
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename IN (
        'admins','app_users','clinics','professionals','clinic_users','patients',
        'convenio_empresas','services','convenio_servicos','servicos_vinculados',
        'pacotes','pacote_pacientes','profissional_comissoes','appointments',
        'anamnese_models','atendimentos','atestados','receitas','evolucoes',
        'acompanhamentos','produtos','contas_pagar','contas_receber','access_logs',
        'convenio_clinicas','prontuarios'
      )
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated ON %I', r.tablename, r.tablename);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated BEFORE UPDATE ON %I
       FOR EACH ROW EXECUTE PROCEDURE medcorporate_touch_updated_date()',
      r.tablename, r.tablename
    );
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- Índices (FKs e filtros frequentes)
-- ---------------------------------------------------------------------------
CREATE INDEX idx_patients_clinic_id ON patients(clinic_id);
CREATE INDEX idx_clinic_users_clinic_id ON clinic_users(clinic_id);
CREATE INDEX idx_professionals_clinica_origem ON professionals(clinica_origem_id);
CREATE INDEX idx_services_clinic_id ON services(clinic_id);
CREATE INDEX idx_appointments_clinic_id ON appointments(clinic_id);
CREATE INDEX idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX idx_appointments_professional_id ON appointments(professional_id);
CREATE INDEX idx_appointments_date ON appointments(appointment_date);
CREATE INDEX idx_atendimentos_clinic_id ON atendimentos(clinic_id);
CREATE INDEX idx_atendimentos_appointment_id ON atendimentos(appointment_id);
CREATE INDEX idx_convenio_empresas_clinica_id ON convenio_empresas(clinica_id);
CREATE INDEX idx_convenio_servicos_service ON convenio_servicos(service_id);
CREATE INDEX idx_access_logs_clinic_id ON access_logs(clinic_id);
CREATE INDEX idx_contas_receber_clinic_id ON contas_receber(clinic_id);

-- ---------------------------------------------------------------------------
-- RLS (desenvolvimento — substitua em produção)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename IN (
        'admins','app_users','clinics','professionals','clinic_users','patients',
        'convenio_empresas','services','convenio_servicos','servicos_vinculados',
        'pacotes','pacote_pacientes','profissional_comissoes','appointments',
        'anamnese_models','atendimentos','atestados','receitas','evolucoes',
        'acompanhamentos','produtos','contas_pagar','contas_receber','access_logs',
        'convenio_clinicas','prontuarios'
      )
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', r.tablename);
    EXECUTE format('DROP POLICY IF EXISTS medcorporate_dev_anon ON %I', r.tablename);
    EXECUTE format('DROP POLICY IF EXISTS medcorporate_dev_auth ON %I', r.tablename);
    EXECUTE format(
      'CREATE POLICY medcorporate_dev_anon ON %I FOR ALL TO anon USING (true) WITH CHECK (true)',
      r.tablename
    );
    EXECUTE format(
      'CREATE POLICY medcorporate_dev_auth ON %I FOR ALL TO authenticated USING (true) WITH CHECK (true)',
      r.tablename
    );
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- Storage bucket uploads (opcional)
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('uploads', 'uploads', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

DROP POLICY IF EXISTS "medcorporate_uploads_select" ON storage.objects;
DROP POLICY IF EXISTS "medcorporate_uploads_insert" ON storage.objects;
DROP POLICY IF EXISTS "medcorporate_uploads_update" ON storage.objects;
DROP POLICY IF EXISTS "medcorporate_uploads_delete" ON storage.objects;

CREATE POLICY "medcorporate_uploads_select"
  ON storage.objects FOR SELECT USING (bucket_id = 'uploads');
CREATE POLICY "medcorporate_uploads_insert"
  ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'uploads');
CREATE POLICY "medcorporate_uploads_update"
  ON storage.objects FOR UPDATE USING (bucket_id = 'uploads');
CREATE POLICY "medcorporate_uploads_delete"
  ON storage.objects FOR DELETE USING (bucket_id = 'uploads');

-- =============================================================================
-- Fim. Importe os CSV via Supabase Table Editor ou COPY após alinhar colunas.
-- =============================================================================
