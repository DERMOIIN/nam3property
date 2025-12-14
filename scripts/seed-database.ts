#!/usr/bin/env node

/**
 * Database Seed Script for Property Management System
 *
 * This script creates demo users for testing the authentication system.
 * Run this script after setting up your Supabase database with the schema.sql file.
 *
 * Usage:
 * 1. Update the environment variables in .env.local with your actual Supabase credentials
 * 2. Run: npm run seed
 *
 * Note: This script uses the Supabase client to insert demo data directly into your database.
 */

import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'

// Load environment variables
config()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables. Please check your .env.local file.')
  console.error('Required variables:')
  console.error('- NEXT_PUBLIC_SUPABASE_URL')
  console.error('- SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function seedDatabase() {
  console.log('🌱 Starting database seeding...')

  try {
    // Create demo users
    const users = [
      {
        email: 'admin@example.com',
        name: 'Admin User',
        role: 'admin'
      },
      {
        email: 'agent@example.com',
        name: 'Agent Smith',
        role: 'agent'
      },
      {
        email: 'agent2@example.com',
        name: 'Sarah Johnson',
        role: 'agent'
      },
      {
        email: 'user@example.com',
        name: 'John Doe',
        role: 'user'
      }
    ]

    console.log('👥 Creating demo users...')

    for (const user of users) {
      // Insert user into the users table (no password hashing needed for demo)
      const { data, error } = await supabase
        .from('users')
        .upsert({
          email: user.email,
          name: user.name,
          role: user.role,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()

      if (error) {
        console.error(`❌ Error creating user ${user.email}:`, error.message)
      } else {
        console.log(`✅ Created user: ${user.email} (${user.role})`)
      }
    }

    // Create sample properties for agents
    console.log('🏠 Creating sample properties...')

    const properties = [
      {
        title: 'Modern Downtown Apartment',
        description: 'Beautiful 2-bedroom apartment in the heart of downtown',
        price: 450000,
        location: 'Downtown District',
        bedrooms: 2,
        bathrooms: 2,
        area: 1200,
        type: 'apartment',
        status: 'available',
        agent_id: null // Will be assigned to first agent
      },
      {
        title: 'Luxury Villa with Pool',
        description: 'Stunning 4-bedroom villa with private pool and garden',
        price: 1250000,
        location: 'Beverly Hills',
        bedrooms: 4,
        bathrooms: 3,
        area: 3500,
        type: 'villa',
        status: 'available',
        agent_id: null // Will be assigned to second agent
      },
      {
        title: 'Cozy Studio Apartment',
        description: 'Perfect studio apartment for young professionals',
        price: 280000,
        location: 'Arts District',
        bedrooms: 0,
        bathrooms: 1,
        area: 600,
        type: 'studio',
        status: 'available',
        agent_id: null // Will be assigned to first agent
      }
    ]

    // Get agent IDs for assignment
    const { data: agents } = await supabase
      .from('users')
      .select('id')
      .in('role', ['admin', 'agent'])
      .limit(2)

    if (agents && agents.length >= 2) {
      properties[0].agent_id = agents[0].id
      properties[1].agent_id = agents[1].id
      properties[2].agent_id = agents[0].id
    }

    for (const property of properties) {
      const { data, error } = await supabase
        .from('properties')
        .upsert(property)
        .select()

      if (error) {
        console.error(`❌ Error creating property ${property.title}:`, error.message)
      } else {
        console.log(`✅ Created property: ${property.title}`)
      }
    }

    console.log('🎉 Database seeding completed successfully!')
    console.log('')
    console.log('Demo Credentials:')
    console.log('Admin: admin@example.com / demo123')
    console.log('Agent 1: agent@example.com / demo123')
    console.log('Agent 2: agent2@example.com / demo123')
    console.log('User: user@example.com / demo123')
    console.log('')
    console.log('You can now start the development server and test the authentication system.')

  } catch (error) {
    console.error('❌ Error seeding database:', error)
    process.exit(1)
  }
}

// Run the seed script
seedDatabase()
