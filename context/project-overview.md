# Project Overview (Frontend)

## Product

**`hinthar-student-service-admin`** is the unified **Next.js 16** web application (port `3000`) for the **Hinthar School Platform**, backed by `Hinthar-core-backend` (port `8000`). Following the 2026-12-05 consolidation, it combines Student Service Administration, Academic Administration, and the 3-station Gate Check-In system (`/check-in`, `/terminal`, `/pending`) into one app.

See [current-state.md](./current-state.md) for what is implemented and verified today, and [vision-road.md](./vision-road.md) for the planned backward roadmap.

## Users and Roles

- **`ADMIN`**: Full access to Admin Hub (`/`), Directory (`/academic-setup`), Schedules (`/schedule`), Teachers (`/teachers`), Student & Teacher Attendance (`/attendance`, `/teacher-attendance`), Academic Calendar (`/academic-year`), and Gate Check-In (`/check-in`, `/terminal`, `/pending`).
- **`STUDENT_SERVICE_ADMIN`**: Student directory, parents, student attendance, and Gate Check-In (`/check-in`, `/terminal`, `/pending`).
- **`ACADEMIC_ADMIN`**: Academic setup, schedules, teachers, teacher attendance, and academic calendar.
- **`FINANCE_ADMIN`**: Scoped directory view (Finance UI pending requirements).
- **`GATE_KIOSK`**: Locked strictly to `/terminal` (Gate Entry Kiosk QR/manual scan).
- **`RECEPTION`**: Locked strictly to `/pending` (Reception Pending Verification queue).
- **`TEACHER` / `STUDENT` / `PARENT`**: Planned read-only/self-service views in [vision-road.md](./vision-road.md).

## Domain Rules

- **Gate Check-In vs. Class Attendance**: `/check-in`, `/terminal`, and `/pending` track daily **campus arrival** (`CheckIn`) and are separate from `/attendance` (`StudentSessionAttendance` per class period), which will reuse the same student QR badge (`checkInToken`) in Vision Road Phase 3.
- **O-Level Fixed Exam Terms**: `Term 1`–`Term 3` in `K Batch` / `L Batch` represent **Midterm**, **Final**, and **Pearson Exam**.
- **Campus / Building**: `Shwe Padauk Campus`, `Shwe Hinthar Campus`, `Ywama Campus`, `Online`.
