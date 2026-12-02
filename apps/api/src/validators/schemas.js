const { z } = require('zod');
const email = z.string().email();
const sortOrder = z.number().int().min(0).max(100000).default(0);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}, 'Invalid date');
const loginSchema = z.object({ email, password: z.string().min(8) });
const profileSchema = z.object({
  full_name: z.string().min(1), title: z.string().min(1), bio: z.string().min(1),
  avatar_url: z.string().url().optional().or(z.literal('')),
  location: z.string().optional(), email: email.optional().or(z.literal('')),
  github_url: z.string().url().optional().or(z.literal('')),
  linkedin_url: z.string().url().optional().or(z.literal('')),
  website_url: z.string().url().optional().or(z.literal('')),
});
const projectSchema = z.object({
  title: z.string().min(3).max(120),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  summary: z.string().min(10).max(300),
  description: z.string().min(20),
  tech_stack: z.array(z.string()).min(1),
  demo_url: z.string().url().optional().or(z.literal('')),
  repo_url: z.string().url().optional().or(z.literal('')),
  status: z.enum(['draft','published']).default('draft'),
  sort_order: sortOrder,
});
const skillSchema = z.object({
  name: z.string().min(2).max(50), category: z.string().min(1),
  level: z.number().int().min(1).max(5), sort_order: sortOrder,
});
const experienceSchema = z.object({
  company: z.string().min(1), role: z.string().min(1),
  start_date: isoDate,
  end_date: z.union([isoDate, z.literal(''), z.null()]).optional(),
  description: z.string().optional(),
  sort_order: sortOrder,
}).refine((value) => !value.end_date || value.end_date >= value.start_date, {
  message: 'end_date is before start_date',
  path: ['end_date'],
});
const contactSchema = z.object({
  name: z.string().min(2).max(100), email,
  subject: z.string().max(150).optional().or(z.literal('')),
  message: z.string().min(10).max(2000),
});
const messageSchema = contactSchema.extend({
  is_read: z.boolean(),
});
module.exports = { loginSchema, profileSchema, projectSchema, skillSchema, experienceSchema, contactSchema, messageSchema };
