import { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { supabase } from "@/lib/supabase"

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          console.log("Missing credentials")
          return null
        }

        try {
          console.log("Attempting auth for:", credentials.email)

          // Check if user exists in our custom users table
          const { data: user, error } = await supabase
            .from('users')
            .select('*')
            .eq('email', credentials.email)
            .single()

          if (error) {
            console.log("Supabase error:", error.message)
            return null
          }

          if (!user) {
            console.log("User not found:", credentials.email)
            return null
          }

          console.log("User found:", user.email, "Role:", user.role)

          // Password validation
          // Check if user has a password stored in database
          let isPasswordValid = false
          
          if (user.password) {
            // User has password in database (agents created through admin panel)
            isPasswordValid = credentials.password === user.password
          } else {
            // Fallback for users without stored password (admin account)
            isPasswordValid = 
              credentials.password === "demo123" || // Demo password
              credentials.password === "t8PTCvT5z!Ec/Bu" // Admin password
          }

          if (!isPasswordValid) {
            console.log("Invalid password for:", credentials.email)
            return null
          }

          console.log("Auth successful for:", credentials.email)
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          }
        } catch (error) {
          console.error("Auth error:", error)
          return null
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
        token.id = user.id
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
      }
      return session
    },
  },
  pages: {
    signIn: '/auth/signin',
    signOut: '/auth/signout',
  },
  session: {
    strategy: 'jwt',
  },
  secret: process.env.NEXTAUTH_SECRET,
}
