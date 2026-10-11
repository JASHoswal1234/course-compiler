import { z } from 'zod'

const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  GEMINI_API_KEY: z.string().min(1).optional(),
})

export type Env = z.infer<typeof envSchema>

let env: Env | null = null

export function validateEnv(): Env {
  if (env) return env

  try {
    env = envSchema.parse({
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
      GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    })
    return env
  } catch (error) {
    if (error instanceof z.ZodError) {
      const missing = error.issues.map((e) => e.path.join('.')).join(', ')
      throw new Error(
        `Missing or invalid environment variables: ${missing}\n\n` +
          'Please copy .env.example to .env.local and fill in the required values.'
      )
    }
    throw error
  }
}

export function getEnv(): Env {
  if (!env) {
    throw new Error('Environment variables not validated. Call validateEnv() first.')
  }
  return env
}
