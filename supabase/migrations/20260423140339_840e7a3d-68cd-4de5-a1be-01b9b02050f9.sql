-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('admin', 'user');
CREATE TYPE public.user_category AS ENUM ('OC', 'BC_A', 'BC_B', 'BC_C', 'BC_D', 'BC_E', 'SC', 'ST', 'EWS');
CREATE TYPE public.user_gender AS ENUM ('male', 'female', 'other');
CREATE TYPE public.course_level AS ENUM ('after_10', 'after_12');
CREATE TYPE public.college_type AS ENUM ('government', 'private', 'aided', 'autonomous');

-- ============ UPDATED_AT TRIGGER ============
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  city TEXT,
  school TEXT,
  category public.user_category,
  gender public.user_gender,
  class_level TEXT,
  annual_family_income NUMERIC,
  preferred_courses TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ USER ROLES (separate, secure) ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

-- ============ AUTO-CREATE PROFILE & DEFAULT ROLE ON SIGNUP ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ COURSES ============
CREATE TABLE public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  level public.course_level NOT NULL,
  duration_years NUMERIC NOT NULL,
  eligibility TEXT NOT NULL,
  career_outcomes TEXT[],
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_courses_updated BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ EXAMS ============
CREATE TABLE public.exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  conducting_body TEXT,
  eligibility TEXT NOT NULL,
  syllabus TEXT,
  important_dates JSONB,
  official_url TEXT,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_exams_updated BEFORE UPDATE ON public.exams
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ COLLEGES ============
CREATE TABLE public.colleges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  district TEXT NOT NULL,
  city TEXT,
  type public.college_type NOT NULL,
  courses_offered TEXT[],
  fees_min NUMERIC,
  fees_max NUMERIC,
  nirf_rank INTEGER,
  established_year INTEGER,
  website TEXT,
  description TEXT,
  facilities TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_colleges_updated BEFORE UPDATE ON public.colleges
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_colleges_district ON public.colleges(district);
CREATE INDEX idx_colleges_type ON public.colleges(type);

-- ============ CUTOFFS ============
CREATE TABLE public.cutoffs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id UUID NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  exam_slug TEXT NOT NULL,
  branch TEXT NOT NULL,
  category public.user_category NOT NULL,
  gender public.user_gender NOT NULL,
  year INTEGER NOT NULL,
  closing_rank INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.cutoffs ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_cutoffs_lookup ON public.cutoffs(exam_slug, branch, category, gender, year);
CREATE INDEX idx_cutoffs_college ON public.cutoffs(college_id);

-- ============ SCHOLARSHIPS ============
CREATE TABLE public.scholarships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL,
  description TEXT,
  eligible_categories public.user_category[],
  eligible_genders public.user_gender[],
  max_annual_income NUMERIC,
  eligible_courses TEXT[],
  amount TEXT,
  deadline DATE,
  official_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_scholarships_updated BEFORE UPDATE ON public.scholarships
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ FAQS ============
CREATE TABLE public.faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_faqs_updated BEFORE UPDATE ON public.faqs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ QUERIES ============
CREATE TABLE public.queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT,
  answered_by UUID REFERENCES auth.users(id),
  answered_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.queries ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_queries_updated BEFORE UPDATE ON public.queries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_queries_user ON public.queries(user_id);

-- ============ RLS POLICIES ============

-- profiles
CREATE POLICY "users view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- user_roles
CREATE POLICY "users read own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- public read tables (courses, exams, colleges, cutoffs, scholarships, faqs)
CREATE POLICY "public read courses" ON public.courses FOR SELECT USING (true);
CREATE POLICY "admins write courses" ON public.courses FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "public read exams" ON public.exams FOR SELECT USING (true);
CREATE POLICY "admins write exams" ON public.exams FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "public read colleges" ON public.colleges FOR SELECT USING (true);
CREATE POLICY "admins write colleges" ON public.colleges FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "public read cutoffs" ON public.cutoffs FOR SELECT USING (true);
CREATE POLICY "admins write cutoffs" ON public.cutoffs FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "public read scholarships" ON public.scholarships FOR SELECT USING (true);
CREATE POLICY "admins write scholarships" ON public.scholarships FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "public read faqs" ON public.faqs FOR SELECT USING (true);
CREATE POLICY "admins write faqs" ON public.faqs FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- queries
CREATE POLICY "users read own queries" ON public.queries FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "users insert own queries" ON public.queries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins update queries" ON public.queries FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "users delete own queries" ON public.queries FOR DELETE USING (auth.uid() = user_id);

-- ============ SEED DATA ============

INSERT INTO public.courses (name, slug, level, duration_years, eligibility, career_outcomes, description) VALUES
('B.Tech (Engineering)', 'btech', 'after_12', 4, 'Class 12 with PCM, qualify TS EAMCET / JEE Main', ARRAY['Software Engineer','Mechanical Engineer','Civil Engineer','Data Scientist'], 'Bachelor of Technology — 4-year engineering programme covering Computer Science, ECE, Mechanical, Civil and more.'),
('MBBS', 'mbbs', 'after_12', 5.5, 'Class 12 with PCB (50% min), qualify NEET-UG', ARRAY['Doctor','Surgeon','Medical Researcher'], 'Bachelor of Medicine and Bachelor of Surgery — gateway to a medical career.'),
('B.Sc (Agriculture)', 'bsc-agri', 'after_12', 4, 'Class 12 with PCB/PCM, qualify ICAR AIEEA', ARRAY['Agricultural Officer','Farm Manager','Agri-Researcher'], 'Bachelor of Science in Agriculture — modern farming, agribusiness and rural development.'),
('B.Pharmacy', 'bpharm', 'after_12', 4, 'Class 12 with PCB/PCM, TS EAMCET (Agri & Med stream)', ARRAY['Pharmacist','Drug Inspector','Clinical Research'], 'Bachelor of Pharmacy — drug development, dispensing and pharmaceutical sciences.'),
('B.Com', 'bcom', 'after_12', 3, 'Class 12 in any stream', ARRAY['Accountant','CA aspirant','Banking Officer'], 'Bachelor of Commerce — accounting, finance and business fundamentals.'),
('B.Sc (General)', 'bsc', 'after_12', 3, 'Class 12 with relevant science subjects', ARRAY['Lab Technician','Research Assistant','Teacher'], 'Bachelor of Science across Physics, Chemistry, Maths, Biology, Computer Science streams.'),
('BA', 'ba', 'after_12', 3, 'Class 12 in any stream', ARRAY['Civil Services','Teaching','Journalism'], 'Bachelor of Arts — humanities, social sciences and languages.'),
('Diploma in Engineering', 'diploma-engg', 'after_10', 3, 'Class 10 pass, qualify TS POLYCET', ARRAY['Junior Engineer','Technician','Lateral entry to B.Tech'], '3-year polytechnic diploma — direct path to engineering jobs after Class 10.'),
('ITI Trades', 'iti', 'after_10', 1, 'Class 10 pass (some trades 8th)', ARRAY['Skilled Tradesperson','Industrial Worker','Self-employment'], 'Industrial Training Institute trades — electrician, fitter, mechanic and more.'),
('Intermediate (MPC/BiPC/CEC)', 'intermediate', 'after_10', 2, 'Class 10 pass', ARRAY['Foundation for B.Tech','MBBS','B.Com and more'], 'Telangana Board Intermediate — the standard 2-year path between Class 10 and degree college.');

INSERT INTO public.exams (name, slug, full_name, conducting_body, eligibility, syllabus, important_dates, official_url, description) VALUES
('TS EAMCET', 'eamcet', 'Telangana State Engineering, Agriculture and Medical Common Entrance Test', 'JNTU Hyderabad / TSCHE', 'Class 12 with PCM (Engg) or PCB (Agri & Med); 45% (OC) / 40% (reserved)', 'Mathematics/Biology, Physics, Chemistry — Class 11 & 12 syllabus', '{"registration":"March 2025","exam":"May 2025","results":"June 2025","counselling":"July 2025"}'::jsonb, 'https://eapcet.tsche.ac.in', 'State-level entrance for engineering, agriculture and pharmacy admissions in Telangana.'),
('NEET-UG', 'neet', 'National Eligibility cum Entrance Test (Undergraduate)', 'National Testing Agency (NTA)', 'Class 12 with PCB (50% OC / 40% reserved); minimum 17 years', 'Physics, Chemistry, Botany, Zoology — NCERT Class 11 & 12', '{"registration":"February 2025","exam":"May 2025","results":"June 2025","counselling":"July-August 2025"}'::jsonb, 'https://neet.nta.nic.in', 'Single national entrance for MBBS, BDS, AYUSH and veterinary courses across India.'),
('JEE Main', 'jee-main', 'Joint Entrance Examination — Main', 'National Testing Agency (NTA)', 'Class 12 with PCM; 75% aggregate or top 20 percentile for NIT/IIIT', 'Physics, Chemistry, Mathematics — Class 11 & 12 CBSE-aligned', '{"session1":"January 2025","session2":"April 2025","results":"April-May 2025"}'::jsonb, 'https://jeemain.nta.nic.in', 'Gateway to NITs, IIITs, GFTIs and qualifier for JEE Advanced (IITs).'),
('ICAR AIEEA', 'icar-aieea', 'ICAR All India Entrance Examination for Admission', 'National Testing Agency (NTA)', 'Class 12 with PCB/PCM/Agriculture (50%)', 'Physics, Chemistry, Biology/Mathematics, Agriculture', '{"registration":"April 2025","exam":"July 2025","counselling":"August 2025"}'::jsonb, 'https://icar.nta.nic.in', 'National exam for admission to agricultural universities under ICAR.');

INSERT INTO public.colleges (name, code, slug, district, city, type, courses_offered, fees_min, fees_max, nirf_rank, established_year, website, description, facilities) VALUES
('JNTU Hyderabad', 'JNTUH', 'jntu-hyderabad', 'Hyderabad', 'Kukatpally', 'government', ARRAY['B.Tech','M.Tech','MBA','Ph.D'], 25000, 80000, 78, 1972, 'https://jntuh.ac.in', 'Premier state technical university — flagship engineering institute of Telangana.', ARRAY['Hostel','Library','Sports Complex','Wi-Fi','Labs']),
('University College of Engineering, Osmania University', 'OU-CE', 'osmania-engineering', 'Hyderabad', 'Amberpet', 'government', ARRAY['B.Tech','M.Tech'], 20000, 60000, 92, 1929, 'https://www.osmania.ac.in', 'Historic engineering college under Osmania University, Hyderabad.', ARRAY['Hostel','Library','Auditorium','Labs']),
('CBIT Hyderabad', 'CBIT', 'cbit-hyderabad', 'Hyderabad', 'Gandipet', 'autonomous', ARRAY['B.Tech','M.Tech','MBA','MCA'], 130000, 180000, 110, 1979, 'https://www.cbit.ac.in', 'Chaitanya Bharathi Institute of Technology — top private autonomous engineering college.', ARRAY['Hostel','Cafeteria','Sports','Wi-Fi','Innovation Lab']),
('Vasavi College of Engineering', 'VASAVI', 'vasavi-engineering', 'Hyderabad', 'Ibrahimbagh', 'private', ARRAY['B.Tech','M.Tech'], 110000, 160000, 175, 1981, 'https://www.vce.ac.in', 'Reputed private engineering college affiliated to Osmania University.', ARRAY['Library','Labs','Sports','Wi-Fi']),
('VNR Vignana Jyothi Institute of Engineering & Tech', 'VNRVJIET', 'vnr-vjiet', 'Hyderabad', 'Bachupally', 'private', ARRAY['B.Tech','M.Tech','MBA'], 130000, 170000, 140, 1995, 'https://www.vnrvjiet.ac.in', 'Top private engineering college with strong placements.', ARRAY['Hostel','Cafeteria','Library','Labs']),
('Gandhi Medical College', 'GMC-HYD', 'gandhi-medical-college', 'Hyderabad', 'Secunderabad', 'government', ARRAY['MBBS','MD','MS'], 15000, 50000, 45, 1954, 'https://gandhimedicalcollege.com', 'Premier government medical college attached to Gandhi Hospital.', ARRAY['Hostel','Hospital','Library','Labs']),
('Osmania Medical College', 'OMC', 'osmania-medical-college', 'Hyderabad', 'Koti', 'government', ARRAY['MBBS','MD','MS'], 15000, 50000, 32, 1846, 'https://omc.telangana.gov.in', 'One of India''s oldest medical colleges, attached to Osmania General Hospital.', ARRAY['Hostel','Hospital','Library']),
('Kakatiya Medical College', 'KMC', 'kakatiya-medical-college', 'Warangal', 'Warangal', 'government', ARRAY['MBBS','MD'], 15000, 50000, 88, 1959, 'https://kmc.telangana.gov.in', 'Major government medical college in northern Telangana.', ARRAY['Hostel','Hospital','Library']),
('National Institute of Technology, Warangal', 'NITW', 'nit-warangal', 'Warangal', 'Warangal', 'government', ARRAY['B.Tech','M.Tech','Ph.D','MCA'], 90000, 140000, 19, 1959, 'https://nitw.ac.in', 'Premier centrally funded NIT — among India''s top 20 engineering institutes.', ARRAY['Hostel','Library','Sports','Innovation Hub','Wi-Fi']),
('IIIT Hyderabad', 'IIITH', 'iiit-hyderabad', 'Hyderabad', 'Gachibowli', 'autonomous', ARRAY['B.Tech','Dual Degree','M.Tech','Ph.D'], 320000, 400000, 47, 1998, 'https://www.iiit.ac.in', 'Internationally recognised research-driven institute focused on IT and computing.', ARRAY['Hostel','Research Labs','Library','Sports']),
('Mahatma Gandhi University', 'MGU', 'mahatma-gandhi-university', 'Nalgonda', 'Nalgonda', 'government', ARRAY['B.Tech','B.Sc','BA','B.Com','M.A.'], 8000, 40000, NULL, 2007, 'https://mguniversity.ac.in', 'State university serving southern Telangana districts.', ARRAY['Library','Hostel']),
('Kakatiya University', 'KU', 'kakatiya-university', 'Warangal', 'Warangal', 'government', ARRAY['B.Sc','BA','B.Com','M.Sc','MBA'], 6000, 35000, NULL, 1976, 'https://www.kakatiya.ac.in', 'Major state university in Warangal offering arts, science and commerce.', ARRAY['Library','Hostel','Sports']);

-- Sample cutoffs (last 3 years) for engineering CSE branch in EAMCET
INSERT INTO public.cutoffs (college_id, exam_slug, branch, category, gender, year, closing_rank)
SELECT c.id, 'eamcet', 'CSE', cat, gen, yr, base_rank
FROM public.colleges c
CROSS JOIN (VALUES
  ('jntu-hyderabad', 800, 1500, 4500, 2200),
  ('osmania-engineering', 1200, 2200, 6500, 3000),
  ('cbit-hyderabad', 600, 1100, 3800, 1700),
  ('vasavi-engineering', 1500, 2700, 7200, 3600),
  ('vnr-vjiet', 1100, 2000, 5800, 2700)
) AS base(slug, oc, bcb, sc, female_oc)
CROSS JOIN (VALUES ('OC'::user_category), ('BC_B'::user_category), ('SC'::user_category)) AS cats(cat)
CROSS JOIN (VALUES ('male'::user_gender), ('female'::user_gender)) AS gens(gen)
CROSS JOIN (VALUES (2024, 1.0), (2023, 0.95), (2022, 0.9)) AS years(yr, mult)
CROSS JOIN LATERAL (
  SELECT (CASE cat
    WHEN 'OC' THEN base.oc
    WHEN 'BC_B' THEN base.bcb
    WHEN 'SC' THEN base.sc
  END * mult * (CASE WHEN gen = 'female' THEN 1.15 ELSE 1.0 END))::int AS base_rank
) AS r
WHERE c.slug = base.slug;

-- Cutoffs for ECE branch (slightly higher than CSE = easier)
INSERT INTO public.cutoffs (college_id, exam_slug, branch, category, gender, year, closing_rank)
SELECT c.id, 'eamcet', 'ECE', cat, gen, yr, (base_rank * 1.4)::int
FROM public.colleges c
CROSS JOIN (VALUES
  ('jntu-hyderabad', 1200), ('osmania-engineering', 1800),
  ('cbit-hyderabad', 900), ('vasavi-engineering', 2200), ('vnr-vjiet', 1700)
) AS base(slug, base_rank)
CROSS JOIN (VALUES ('OC'::user_category), ('BC_B'::user_category), ('SC'::user_category)) AS cats(cat)
CROSS JOIN (VALUES ('male'::user_gender), ('female'::user_gender)) AS gens(gen)
CROSS JOIN (VALUES (2024), (2023), (2022)) AS years(yr)
WHERE c.slug = base.slug;

-- Cutoffs for MBBS via NEET
INSERT INTO public.cutoffs (college_id, exam_slug, branch, category, gender, year, closing_rank)
SELECT c.id, 'neet', 'MBBS', cat, gen, yr, base_rank
FROM public.colleges c
CROSS JOIN (VALUES
  ('gandhi-medical-college', 2500, 5500, 18000),
  ('osmania-medical-college', 1800, 4500, 15000),
  ('kakatiya-medical-college', 4500, 9500, 25000)
) AS base(slug, oc, bcb, sc)
CROSS JOIN (VALUES ('OC'::user_category), ('BC_B'::user_category), ('SC'::user_category)) AS cats(cat)
CROSS JOIN (VALUES ('male'::user_gender), ('female'::user_gender)) AS gens(gen)
CROSS JOIN (VALUES (2024, 1.0), (2023, 0.95), (2022, 0.9)) AS years(yr, mult)
CROSS JOIN LATERAL (
  SELECT (CASE cat WHEN 'OC' THEN base.oc WHEN 'BC_B' THEN base.bcb WHEN 'SC' THEN base.sc END * mult)::int AS base_rank
) AS r
WHERE c.slug = base.slug;

INSERT INTO public.scholarships (name, slug, provider, description, eligible_categories, eligible_genders, max_annual_income, eligible_courses, amount, deadline, official_url) VALUES
('TS ePASS Post-Matric Scholarship', 'ts-epass', 'Government of Telangana', 'Tuition fee reimbursement and maintenance allowance for SC/ST/BC/EBC/Minority students of Telangana.', ARRAY['SC','ST','BC_A','BC_B','BC_C','BC_D','BC_E']::user_category[], ARRAY['male','female','other']::user_gender[], 200000, ARRAY['B.Tech','MBBS','B.Sc','B.Com','BA','Diploma in Engineering','B.Pharmacy'], 'Full tuition + ₹1,500/month maintenance', '2025-10-31', 'https://telanganaepass.cgg.gov.in'),
('National Means-cum-Merit Scholarship (NMMS)', 'nmms', 'Government of India', 'Scholarship for meritorious students from economically weaker sections to continue education beyond Class 8.', ARRAY['OC','BC_A','BC_B','SC','ST','EWS']::user_category[], ARRAY['male','female','other']::user_gender[], 350000, ARRAY['Intermediate (MPC/BiPC/CEC)'], '₹12,000 per year', '2025-09-30', 'https://scholarships.gov.in'),
('PM YASASVI Scholarship', 'pm-yasasvi', 'Government of India', 'Pre-matric and post-matric scholarships for OBC, EBC and DNT students.', ARRAY['BC_A','BC_B','BC_C','BC_D','BC_E','EWS']::user_category[], ARRAY['male','female','other']::user_gender[], 250000, ARRAY['Intermediate (MPC/BiPC/CEC)','B.Tech','MBBS'], '₹75,000–₹1,25,000 per year', '2025-08-31', 'https://yet.nta.ac.in'),
('Pragati Scholarship for Girl Students (AICTE)', 'pragati-aicte', 'AICTE, Government of India', 'AICTE scholarship for girls pursuing technical education at degree/diploma level.', ARRAY['OC','BC_A','BC_B','BC_C','BC_D','BC_E','SC','ST','EWS']::user_category[], ARRAY['female']::user_gender[], 800000, ARRAY['B.Tech','Diploma in Engineering'], '₹50,000 per year', '2025-10-31', 'https://www.aicte-pragati-saksham-gov.in'),
('Inspire Scholarship (SHE)', 'inspire-she', 'Department of Science & Technology', 'For top 1% Class 12 science students pursuing B.Sc, M.Sc or integrated programmes.', ARRAY['OC','BC_A','BC_B','BC_C','BC_D','BC_E','SC','ST','EWS']::user_category[], ARRAY['male','female','other']::user_gender[], NULL, ARRAY['B.Sc (General)','B.Sc (Agriculture)'], '₹80,000 per year', '2025-07-31', 'https://online-inspire.gov.in'),
('Telangana Minority Overseas Scholarship', 'ts-overseas', 'Government of Telangana — Minorities Welfare', 'Financial assistance for minority students pursuing higher studies abroad after qualifying entrance.', ARRAY['OC','BC_E']::user_category[], ARRAY['male','female','other']::user_gender[], 500000, ARRAY['B.Tech','MBBS'], 'Up to ₹20 lakh', '2025-12-31', 'https://www.tsmdfc.telangana.gov.in');

INSERT INTO public.faqs (question, answer, category, display_order) VALUES
('What is TS EAMCET?', 'TS EAMCET (Engineering, Agriculture and Medical Common Entrance Test) is a state-level entrance exam conducted by JNTU Hyderabad on behalf of TSCHE for admission to Engineering, Agriculture and Pharmacy courses in Telangana.', 'Exams', 1),
('Who can apply for ePASS scholarship?', 'Students belonging to SC, ST, BC, EBC and Minority categories with annual family income below ₹2,00,000 (₹2,50,000 for some categories) and admitted to a recognised institution in Telangana.', 'Scholarships', 2),
('How does the College Predictor work?', 'You enter your expected rank, category and gender. We compare it with the closing ranks of the last 3 years from the official EAMCET counselling data and classify colleges as Safe (rank well below cutoff), Moderate (close to cutoff) or Aspirational (above cutoff but worth trying).', 'Predictor', 3),
('What is the difference between Diploma and B.Tech?', 'Diploma is a 3-year polytechnic course you can join right after Class 10. B.Tech is a 4-year degree you join after Class 12 (or via lateral entry after diploma). B.Tech opens broader career and higher-study options.', 'Courses', 4),
('When does counselling start for EAMCET?', 'Counselling typically begins in July, after results are declared in June. Multiple phases run through July and August. Always check the official TSCHE website for the latest dates.', 'Exams', 5),
('Can I apply to NEET if I am from BiPC stream?', 'Yes — NEET-UG is mandatory for any MBBS/BDS/AYUSH admission and requires Physics, Chemistry, Biology in Class 12 with at least 50% (40% for reserved categories).', 'Exams', 6),
('Are there scholarships specifically for girl students?', 'Yes. Pragati Scholarship by AICTE is exclusively for girls in technical education and provides ₹50,000 per year. Many state schemes also have additional weightage for female applicants.', 'Scholarships', 7),
('How do I choose between Engineering and Medical after Class 12?', 'Consider your interest (problem-solving with maths vs. life sciences and patient care), your strongest subjects, the duration (B.Tech 4 yrs vs MBBS 5.5 yrs + internship), and long-term lifestyle. Career counsellors on EduPath can help you decide.', 'Guidance', 8);