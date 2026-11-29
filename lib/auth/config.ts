import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { createServerClient } from "@/lib/supabase/server";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Hospital Staff",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        hospital_code: { label: "Hospital Code", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password || !credentials?.hospital_code) {
          return null;
        }

        const supabase = createServerClient();

        const { data: hospital, error: hospitalError } = await supabase
          .from("hospitals")
          .select("hospital_id")
          .eq("code", credentials.hospital_code)
          .single();

        if (hospitalError || !hospital) {
          return null;
        }

        const { data: staff, error: staffError } = await supabase
          .from("hospital_staff")
          .select("*")
          .eq("email", credentials.email)
          .eq("hospital_id", hospital.hospital_id)
          .eq("account_status", "active")
          .single();

        if (staffError || !staff) {
          return null;
        }

        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email: credentials.email,
          password: credentials.password,
        });

        if (authError || !authData.user) {
          return null;
        }

        return {
          id: staff.staff_id,
          email: staff.email,
          name: staff.staff_name,
          role: staff.staff_role,
          hospitalId: hospital.hospital_id,
          hospitalCode: credentials.hospital_code,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.hospitalId = (user as any).hospitalId;
        token.hospitalCode = (user as any).hospitalCode;
        token.staffRole = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).hospitalId = token.hospitalId;
        (session.user as any).hospitalCode = token.hospitalCode;
        (session.user as any).staffRole = token.staffRole;
      }
      return session;
    },
  },
  pages: {
    signIn: "/hospital/login",
    error: "/hospital/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60,
  },
  secret: process.env.NEXTAUTH_SECRET,
};
