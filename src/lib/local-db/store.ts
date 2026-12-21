import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

export const LOCAL_AUTH_COOKIE = 'local_demo_uid'

export function isLocalDbEnabled(): boolean {
  return process.env.NEXT_PUBLIC_USE_LOCAL_DB === 'true'
}

export type LocalRow = Record<string, unknown>

export interface LocalDatabase {
  users: Array<{
    id: string
    email: string
    password: string
    user_metadata: { full_name: string; role: 'student' | 'tg' | 'hod' | 'guard' }
  }>
  profiles: Array<{
    id: string
    email: string
    full_name: string
    phone: string | null
    role: 'student' | 'tg' | 'hod' | 'guard'
  }>
  tgs: Array<{
    id: string
    user_id: string
    teacher_id: string
    department: string
    monthly_pass_limit?: number | null
    semester_pass_limit?: number | null
    created_at: string
  }>
  hods: Array<{
    id: string
    user_id: string
    hod_id: string
    department: string
    created_at: string
  }>
  guards: Array<{
    id: string
    user_id: string
    guard_id: string
    gate_name: string
    shift: string
    created_at: string
  }>
  students: Array<{
    id: string
    user_id: string
    tg_id: string | null
    student_id: string
    roll_no: string
    department: string
    year: string
    division: string
    status: 'UNDER_REVIEW' | 'APPROVED' | 'DECLINED' | 'BLOCKED'
    created_at: string
  }>
  gate_passes: Array<{
    id: string
    student_id: string
    tg_id: string
    hod_id?: string | null
    reason: string
    destination: string
    pass_date: string
    return_date: string
    leaving_time: string
    expected_return_time: string
    additional_info: string | null
    status: string
    tg_remark: string | null
    hod_remark?: string | null
    tg_reviewed_at?: string | null
    hod_reviewed_at?: string | null
    qr_token?: string | null
    qr_generated_at?: string | null
    entry_at?: string | null
    return_at?: string | null
    created_at: string
    updated_at: string
  }>
  gate_logs: Array<{
    id: string
    gate_pass_id: string
    student_id: string
    guard_id: string
    action: 'ENTRY_APPROVED' | 'ENTRY_DECLINED' | 'RETURN_APPROVED' | 'SCAN_CHECK'
    verification_result: 'VALID' | 'PENDING' | 'REJECTED' | 'EXPIRED' | 'ALREADY_USED'
    remarks: string | null
    scanned_at: string
  }>
  notifications: Array<{
    id: string
    user_id: string
    student_id: string | null
    gate_pass_id: string | null
    type: string
    title: string
    message: string
    is_read: boolean
    read_at: string | null
    created_at: string
  }>
  push_subscriptions: Array<Record<string, unknown>>
}

const DB_DIR = path.join(process.cwd(), '.local-db')
const DB_FILE = path.join(DB_DIR, 'data.json')

const TG_USER_ID = '00000000-0000-4000-8000-000000000001'
const TG_ID = '00000000-0000-4000-8000-000000000101'
const STU_USER_ID = '00000000-0000-4000-8000-000000000002'
const STU_ID = '00000000-0000-4000-8000-000000000202'
const HOD_USER_ID = '00000000-0000-4000-8000-000000000003'
const HOD_ID = '00000000-0000-4000-8000-000000000303'
const GUARD_USER_ID = '00000000-0000-4000-8000-000000000004'
const GUARD_ID = '00000000-0000-4000-8000-000000000404'

function buildSeedData(): LocalDatabase {
  const now = new Date()
  const monthsAgo = (m: number, day: number) =>
    new Date(now.getFullYear(), now.getMonth() - m, day, 10, 30, 0)

  const passes = [
    // Current month (Dec) — 3 approved, 2 other
    { reason: 'Central Library', destination: 'University Central Library', d: monthsAgo(0, 18), status: 'pending' as const, remark: null, info: 'Reference books for final year project' },
    { reason: 'Medical Appointment', destination: 'City Care Clinic', d: monthsAgo(0, 14), status: 'approved' as const, remark: null, info: 'Dental checkup' },
    { reason: 'Bank Work', destination: 'SBI Campus Branch', d: monthsAgo(0, 10), status: 'approved' as const, remark: null, info: null },
    { reason: 'Internship Visit', destination: 'Tech Park Office', d: monthsAgo(0, 6), status: 'approved' as const, remark: null, info: 'Interview round 2' },
    { reason: 'Late Evening Event', destination: 'City Auditorium', d: monthsAgo(0, 3), status: 'declined' as const, remark: 'Outside permitted return hours.', info: null },
    // 1 month ago (Nov) — 2 approved, 2 other
    { reason: 'Home Visit', destination: 'Pune Residence', d: monthsAgo(1, 22), status: 'approved' as const, remark: null, info: 'Family function' },
    { reason: 'Medical Appointment', destination: 'City Hospital', d: monthsAgo(1, 15), status: 'approved' as const, remark: null, info: null },
    { reason: 'Tech Meetup', destination: 'Innovation Hub', d: monthsAgo(1, 9), status: 'declined' as const, remark: 'Overlaps with lab exam.', info: null },
    { reason: 'Courier Pickup', destination: 'Main Post Office', d: monthsAgo(1, 4), status: 'pending' as const, remark: null, info: null },
    // 2 months ago (Oct) — 4 approved, 1 other
    { reason: 'Project Hardware', destination: 'Electronics Market', d: monthsAgo(2, 24), status: 'approved' as const, remark: null, info: 'Microcontroller kit' },
    { reason: 'Bank Work', destination: 'HDFC Branch', d: monthsAgo(2, 18), status: 'approved' as const, remark: null, info: null },
    { reason: 'Medical Appointment', destination: 'City Hospital', d: monthsAgo(2, 12), status: 'approved' as const, remark: null, info: null },
    { reason: 'Hackathon Prep', destination: 'Partner College', d: monthsAgo(2, 7), status: 'approved' as const, remark: null, info: null },
    { reason: 'Movie Screening', destination: 'City Mall', d: monthsAgo(2, 2), status: 'declined' as const, remark: 'Non-academic reason.', info: null },
    // 3 months ago (Sep) — 3 approved, 1 other
    { reason: 'Project Hardware', destination: 'Electronics Market', d: monthsAgo(3, 19), status: 'approved' as const, remark: null, info: 'Buying sensors' },
    { reason: 'Library Research', destination: 'State Library', d: monthsAgo(3, 12), status: 'approved' as const, remark: null, info: null },
    { reason: 'Family Function', destination: 'Home Town', d: monthsAgo(3, 5), status: 'approved' as const, remark: null, info: null },
    { reason: 'Sports Trial', destination: 'District Stadium', d: monthsAgo(3, 2), status: 'declined' as const, remark: 'Missing coach approval.', info: null },
    // 4 months ago (Aug) — 2 approved, 1 other
    { reason: 'Bank Work', destination: 'HDFC Branch', d: monthsAgo(4, 20), status: 'approved' as const, remark: null, info: null },
    { reason: 'Medical Checkup', destination: 'Dental Clinic', d: monthsAgo(4, 11), status: 'approved' as const, remark: null, info: null },
    { reason: 'Personal Errand', destination: 'Station Road', d: monthsAgo(4, 4), status: 'pending' as const, remark: null, info: null },
    // 5 months ago (Jul) — 3 approved, 2 other
    { reason: 'Home Visit', destination: 'Nashik Home', d: monthsAgo(5, 21), status: 'approved' as const, remark: null, info: null },
    { reason: 'ID Card Renewal', destination: 'Passport Office', d: monthsAgo(5, 14), status: 'approved' as const, remark: null, info: null },
    { reason: 'Bank Work', destination: 'SBI Branch', d: monthsAgo(5, 9), status: 'approved' as const, remark: null, info: null },
    { reason: 'Workshop', destination: 'Maker Space', d: monthsAgo(5, 6), status: 'declined' as const, remark: 'Rescheduled by organizer.', info: null },
    { reason: 'Optician Visit', destination: 'Vision Care', d: monthsAgo(5, 2), status: 'declined' as const, remark: 'Submit medical slip.', info: null },
    // 6 months ago (Jun) — 2 approved, 2 other
    { reason: 'Project Demo', destination: 'Startup Incubator', d: monthsAgo(6, 17), status: 'approved' as const, remark: null, info: null },
    { reason: 'Medical Appointment', destination: 'City Care Clinic', d: monthsAgo(6, 10), status: 'approved' as const, remark: null, info: null },
    { reason: 'Courier Pickup', destination: 'DTDC Office', d: monthsAgo(6, 5), status: 'declined' as const, remark: 'Outside slot.', info: null },
    { reason: 'Stationery Run', destination: 'College Bookshop', d: monthsAgo(6, 2), status: 'declined' as const, remark: 'Available on campus.', info: null },
    // 7 months ago (May) — 3 approved, 1 other
    { reason: 'Internship Paperwork', destination: 'HR Office', d: monthsAgo(7, 19), status: 'approved' as const, remark: null, info: null },
    { reason: 'Bank Work', destination: 'Axis Bank', d: monthsAgo(7, 12), status: 'approved' as const, remark: null, info: null },
    { reason: 'Home Visit', destination: 'Pune Residence', d: monthsAgo(7, 6), status: 'approved' as const, remark: null, info: null },
    { reason: 'Personal Visit', destination: 'City Center', d: monthsAgo(7, 2), status: 'declined' as const, remark: 'Exam week restriction.', info: null },
  ]

  const gate_passes = passes.map((p, idx) => {
    const dateStr = p.d.toISOString().split('T')[0]
    return {
      id: `10000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`,
      student_id: STU_ID,
      tg_id: TG_ID,
      reason: p.reason,
      destination: p.destination,
      pass_date: dateStr,
      return_date: dateStr,
      leaving_time: '10:30',
      expected_return_time: '16:30',
      additional_info: p.info,
      status: p.status,
      tg_remark: p.remark,
      created_at: p.d.toISOString(),
      updated_at: p.d.toISOString(),
    }
  })

  return {
    users: [
      {
        id: TG_USER_ID,
        email: 'tg@demo.edu',
        password: 'Demo@1234',
        user_metadata: { full_name: 'Prof. Meera Kulkarni', role: 'tg' },
      },
      {
        id: STU_USER_ID,
        email: 'student@demo.edu',
        password: 'Demo@1234',
        user_metadata: { full_name: 'Aarav Sharma', role: 'student' },
      },
      {
        id: HOD_USER_ID,
        email: 'hod@demo.edu',
        password: 'Demo@1234',
        user_metadata: { full_name: 'Dr. Rajesh Deshmukh', role: 'hod' },
      },
      {
        id: GUARD_USER_ID,
        email: 'guard@demo.edu',
        password: 'Demo@1234',
        user_metadata: { full_name: 'Vikram Rathore', role: 'guard' },
      },
    ],
    profiles: [
      {
        id: TG_USER_ID,
        email: 'tg@demo.edu',
        full_name: 'Prof. Meera Kulkarni',
        phone: '+91 98230 11223',
        role: 'tg',
      },
      {
        id: STU_USER_ID,
        email: 'student@demo.edu',
        full_name: 'Aarav Sharma',
        phone: '+91 98765 43210',
        role: 'student',
      },
      {
        id: HOD_USER_ID,
        email: 'hod@demo.edu',
        full_name: 'Dr. Rajesh Deshmukh',
        phone: '+91 98220 44556',
        role: 'hod',
      },
      {
        id: GUARD_USER_ID,
        email: 'guard@demo.edu',
        full_name: 'Vikram Rathore',
        phone: '+91 97654 33221',
        role: 'guard',
      },
    ],
    tgs: [
      {
        id: TG_ID,
        user_id: TG_USER_ID,
        teacher_id: 'TG-101',
        department: 'Computer Science',
        monthly_pass_limit: 5,
        semester_pass_limit: 20,
        created_at: monthsAgo(6, 1).toISOString(),
      },
    ],
    hods: [
      {
        id: HOD_ID,
        user_id: HOD_USER_ID,
        hod_id: 'HOD-CS-01',
        department: 'Computer Science',
        created_at: monthsAgo(6, 1).toISOString(),
      },
    ],
    guards: [
      {
        id: GUARD_ID,
        user_id: GUARD_USER_ID,
        guard_id: 'GRD-01',
        gate_name: 'Main Campus Gate',
        shift: 'Day Shift (07:00 - 19:00)',
        created_at: monthsAgo(6, 1).toISOString(),
      },
    ],
    students: [
      {
        id: STU_ID,
        user_id: STU_USER_ID,
        tg_id: TG_ID,
        student_id: 'STU-2026-01',
        roll_no: 'CS-42',
        department: 'Computer Science',
        year: '3',
        division: 'A',
        status: 'APPROVED',
        created_at: monthsAgo(6, 2).toISOString(),
      },
    ],
    gate_passes,
    gate_logs: [],
    notifications: [
      {
        id: '20000000-0000-4000-8000-000000000001',
        user_id: STU_USER_ID,
        student_id: STU_ID,
        gate_pass_id: gate_passes[1].id,
        type: 'approved',
        title: 'Gate pass approved',
        message: 'Your Medical Appointment gate pass has been approved.',
        is_read: false,
        read_at: null,
        created_at: monthsAgo(0, 14).toISOString(),
      },
      {
        id: '20000000-0000-4000-8000-000000000002',
        user_id: STU_USER_ID,
        student_id: STU_ID,
        gate_pass_id: gate_passes[4].id,
        type: 'declined',
        title: 'Gate pass declined',
        message: 'Your Tech Meetup gate pass was declined: Overlaps with lab exam.',
        is_read: true,
        read_at: monthsAgo(1, 9).toISOString(),
        created_at: monthsAgo(1, 9).toISOString(),
      },
    ],
    push_subscriptions: [],
  }
}

export function readLocalDb(): LocalDatabase {
  if (!fs.existsSync(DB_FILE)) {
    fs.mkdirSync(DB_DIR, { recursive: true })
    const seed = buildSeedData()
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8')
    return seed
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8')
  const db = JSON.parse(raw) as LocalDatabase
  let dirty = false

  if (!Array.isArray(db.hods)) {
    db.hods = []
    dirty = true
  }
  if (!Array.isArray(db.guards)) {
    db.guards = []
    dirty = true
  }
  if (!Array.isArray(db.gate_logs)) {
    db.gate_logs = []
    dirty = true
  }

  if (!db.users.some((u) => u.email === 'hod@demo.edu')) {
    db.users.push({
      id: HOD_USER_ID,
      email: 'hod@demo.edu',
      password: 'Demo@1234',
      user_metadata: { full_name: 'Dr. Rajesh Deshmukh', role: 'hod' },
    })
    dirty = true
  }
  if (!db.profiles.some((p) => p.id === HOD_USER_ID)) {
    db.profiles.push({
      id: HOD_USER_ID,
      email: 'hod@demo.edu',
      full_name: 'Dr. Rajesh Deshmukh',
      phone: '+91 98220 44556',
      role: 'hod',
    })
    dirty = true
  }
  if (!db.hods.some((h) => h.id === HOD_ID)) {
    db.hods.push({
      id: HOD_ID,
      user_id: HOD_USER_ID,
      hod_id: 'HOD-CS-01',
      department: 'Computer Science',
      created_at: new Date().toISOString(),
    })
    dirty = true
  }

  if (!db.users.some((u) => u.email === 'guard@demo.edu')) {
    db.users.push({
      id: GUARD_USER_ID,
      email: 'guard@demo.edu',
      password: 'Demo@1234',
      user_metadata: { full_name: 'Vikram Rathore', role: 'guard' },
    })
    dirty = true
  }
  if (!db.profiles.some((p) => p.id === GUARD_USER_ID)) {
    db.profiles.push({
      id: GUARD_USER_ID,
      email: 'guard@demo.edu',
      full_name: 'Vikram Rathore',
      phone: '+91 97654 33221',
      role: 'guard',
    })
    dirty = true
  }
  if (!db.guards.some((g) => g.id === GUARD_ID)) {
    db.guards.push({
      id: GUARD_ID,
      user_id: GUARD_USER_ID,
      guard_id: 'GRD-01',
      gate_name: 'Main Campus Gate',
      shift: 'Day Shift (07:00 - 19:00)',
      created_at: new Date().toISOString(),
    })
    dirty = true
  }

  const extraTgs = [
    {
      userId: '00000000-0000-4000-8000-000000000021',
      tgId: '00000000-0000-4000-8000-000000000121',
      email: 'tg.it@demo.edu',
      name: 'Prof. Siddharth Nair',
      phone: '+91 98231 11001',
      teacher_id: 'TG-IT-102',
      department: 'Information Technology',
    },
    {
      userId: '00000000-0000-4000-8000-000000000022',
      tgId: '00000000-0000-4000-8000-000000000122',
      email: 'tg.me@demo.edu',
      name: 'Prof. Arvind Joshi',
      phone: '+91 98231 11002',
      teacher_id: 'TG-ME-103',
      department: 'Mechanical Engineering',
    },
    {
      userId: '00000000-0000-4000-8000-000000000023',
      tgId: '00000000-0000-4000-8000-000000000123',
      email: 'tg.ai@demo.edu',
      name: 'Prof. Sneha Deshpande',
      phone: '+91 98231 11003',
      teacher_id: 'TG-AI-104',
      department: 'AI & Data Science',
    },
    {
      userId: '00000000-0000-4000-8000-000000000024',
      tgId: '00000000-0000-4000-8000-000000000124',
      email: 'tg.ec@demo.edu',
      name: 'Prof. Vikram Rao',
      phone: '+91 98231 11004',
      teacher_id: 'TG-EC-105',
      department: 'Electronics & Telecom',
    },
  ]

  for (const et of extraTgs) {
    if (!db.users.some((u) => u.email === et.email)) {
      db.users.push({
        id: et.userId,
        email: et.email,
        password: 'Demo@1234',
        user_metadata: { full_name: et.name, role: 'tg' },
      })
      dirty = true
    }
    if (!db.profiles.some((p) => p.id === et.userId)) {
      db.profiles.push({
        id: et.userId,
        email: et.email,
        full_name: et.name,
        phone: et.phone,
        role: 'tg',
      })
      dirty = true
    }
    if (!db.tgs.some((t) => t.id === et.tgId)) {
      db.tgs.push({
        id: et.tgId,
        user_id: et.userId,
        teacher_id: et.teacher_id,
        department: et.department,
        monthly_pass_limit: 5,
        semester_pass_limit: 20,
        created_at: new Date().toISOString(),
      })
      dirty = true
    }
  }

  const extraStudents = [
    {
      userId: '00000000-0000-4000-8000-000000000011',
      stuId: '00000000-0000-4000-8000-000000000211',
      email: 'riya.it@demo.edu',
      name: 'Riya Patil',
      phone: '+91 98111 22334',
      student_id: 'STU-IT-12',
      roll_no: 'IT-12',
      department: 'Information Technology',
      year: '2',
      division: 'B',
      passes: [
        {
          id: '10000000-0000-4000-8000-000000000101',
          reason: 'Cloud Hackathon',
          destination: 'Tech Innovation Center',
          status: 'PENDING_HOD',
          tg_remark: 'Verified team registration.',
        },
        {
          id: '10000000-0000-4000-8000-000000000102',
          reason: 'Bank KYC Update',
          destination: 'SBI Main Branch',
          status: 'QR_GENERATED',
          tg_remark: null,
        },
      ],
    },
    {
      userId: '00000000-0000-4000-8000-000000000012',
      stuId: '00000000-0000-4000-8000-000000000212',
      email: 'kabir.me@demo.edu',
      name: 'Kabir Verma',
      phone: '+91 98222 33445',
      student_id: 'STU-ME-08',
      roll_no: 'ME-08',
      department: 'Mechanical Engineering',
      year: '3',
      division: 'A',
      passes: [
        {
          id: '10000000-0000-4000-8000-000000000103',
          reason: 'Industrial Workshop Visit',
          destination: 'MIDC Auto Plant',
          status: 'PENDING_TG',
          tg_remark: null,
        },
        {
          id: '10000000-0000-4000-8000-000000000104',
          reason: 'Medical Checkup',
          destination: 'City Hospital',
          status: 'QR_GENERATED',
          tg_remark: null,
        },
      ],
    },
    {
      userId: '00000000-0000-4000-8000-000000000013',
      stuId: '00000000-0000-4000-8000-000000000213',
      email: 'ananya.ai@demo.edu',
      name: 'Ananya Joshi',
      phone: '+91 98333 44556',
      student_id: 'STU-AI-21',
      roll_no: 'AI-21',
      department: 'AI & Data Science',
      year: '4',
      division: 'A',
      passes: [
        {
          id: '10000000-0000-4000-8000-000000000105',
          reason: 'Research Paper Seminar',
          destination: 'COEP Auditorium',
          status: 'PENDING_HOD',
          tg_remark: 'Approved for seminar presentation.',
        },
        {
          id: '10000000-0000-4000-8000-000000000106',
          reason: 'Passport Verification',
          destination: 'Regional Passport Office',
          status: 'COMPLETED',
          tg_remark: null,
        },
      ],
    },
    {
      userId: '00000000-0000-4000-8000-000000000014',
      stuId: '00000000-0000-4000-8000-000000000214',
      email: 'rohan.ec@demo.edu',
      name: 'Rohan Kulkarni',
      phone: '+91 98444 55667',
      student_id: 'STU-EC-15',
      roll_no: 'EC-15',
      department: 'Electronics & Telecom',
      year: '2',
      division: 'C',
      passes: [
        {
          id: '10000000-0000-4000-8000-000000000107',
          reason: 'Component Purchase',
          destination: 'Electronics Market',
          status: 'TG_REJECTED',
          tg_remark: 'Lab session scheduled at requested slot.',
        },
      ],
    },
  ]

  const now = new Date()
  const todayStr = now.toISOString().split('T')[0]

  for (const es of extraStudents) {
    if (!db.users.some((u) => u.email === es.email)) {
      db.users.push({
        id: es.userId,
        email: es.email,
        password: 'Demo@1234',
        user_metadata: { full_name: es.name, role: 'student' },
      })
      dirty = true
    }
    if (!db.profiles.some((p) => p.id === es.userId)) {
      db.profiles.push({
        id: es.userId,
        email: es.email,
        full_name: es.name,
        phone: es.phone,
        role: 'student',
      })
      dirty = true
    }
    const stuDeptTg = extraTgs.find((t) => t.department === es.department)?.tgId || TG_ID
    const existingStu = db.students.find((s) => s.id === es.stuId)
    if (!existingStu) {
      db.students.push({
        id: es.stuId,
        user_id: es.userId,
        tg_id: stuDeptTg,
        student_id: es.student_id,
        roll_no: es.roll_no,
        department: es.department,
        year: es.year,
        division: es.division,
        status: 'APPROVED',
        created_at: now.toISOString(),
      })
      dirty = true
    } else if (existingStu.tg_id !== stuDeptTg) {
      existingStu.tg_id = stuDeptTg
      dirty = true
    }
    for (const ep of es.passes) {
      const existingPass = db.gate_passes.find((gp) => gp.id === ep.id)
      if (!existingPass) {
        db.gate_passes.push({
          id: ep.id,
          student_id: es.stuId,
          tg_id: stuDeptTg,
          reason: ep.reason,
          destination: ep.destination,
          pass_date: todayStr,
          return_date: todayStr,
          leaving_time: '10:30',
          expected_return_time: '16:30',
          additional_info: null,
          status: ep.status,
          tg_remark: ep.tg_remark,
          qr_token: ep.status === 'QR_GENERATED' ? `GP-${ep.id.slice(-6).toUpperCase()}` : null,
          qr_generated_at: ep.status === 'QR_GENERATED' ? now.toISOString() : null,
          created_at: now.toISOString(),
          updated_at: now.toISOString(),
        })
        dirty = true
      } else if (existingPass.tg_id !== stuDeptTg) {
        existingPass.tg_id = stuDeptTg
        dirty = true
      }
    }
  }

  for (const tg of db.tgs) {
    if (tg.monthly_pass_limit === undefined) {
      tg.monthly_pass_limit = 5
      dirty = true
    }
    if (tg.semester_pass_limit === undefined) {
      tg.semester_pass_limit = 20
      dirty = true
    }
  }

  if (dirty) {
    writeLocalDb(db)
  }
  return db
}

export function writeLocalDb(db: LocalDatabase): void {
  fs.mkdirSync(DB_DIR, { recursive: true })
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8')
}

export function newLocalId(): string {
  return crypto.randomUUID()
}
