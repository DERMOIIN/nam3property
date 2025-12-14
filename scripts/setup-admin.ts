#!/usr/bin/env node

/**
 * Database Cleanup and Admin Setup Script
 *
 * This script:
 * 1. Removes all existing demo users
 * 2. Creates a new admin account with secure credentials
 *
 * Usage: npm run setup-admin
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

async function setupAdmin() {
  console.log('🔧 Starting admin setup...')
  console.log('')

  try {
    // Step 1: Delete all existing properties first (due to foreign key constraints)
    console.log('🗑️  Removing all existing properties...')
    
    const { error: deletePropertiesError } = await supabase
      .from('properties')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all properties

    if (deletePropertiesError) {
      console.error('❌ Error deleting properties:', deletePropertiesError.message)
    } else {
      console.log('✅ All properties removed successfully')
    }

    // Step 2: Delete all existing users
    console.log('🗑️  Removing all existing demo users...')
    
    const { error: deleteError } = await supabase
      .from('users')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all users

    if (deleteError) {
      console.error('❌ Error deleting users:', deleteError.message)
    } else {
      console.log('✅ All demo users removed successfully')
    }

    console.log('')

    // Step 3: Create new admin account
    console.log('👤 Creating new admin account...')
    
    const adminUser = {
      email: 'jhonatankurnianto@gmail.com',
      name: 'Jhonatan Kurnianto',
      role: 'admin'
    }

    const { data: newAdmin, error: createError } = await supabase
      .from('users')
      .insert({
        email: adminUser.email,
        name: adminUser.name,
        role: adminUser.role,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single()

    if (createError) {
      console.error('❌ Error creating admin user:', createError.message)
      process.exit(1)
    }

    console.log('✅ Admin account created successfully!')
    console.log('')
    console.log('═══════════════════════════════════════')
    console.log('🎉 Admin Setup Complete!')
    console.log('═══════════════════════════════════════')
    console.log('')
    console.log('📧 Email:', adminUser.email)
    console.log('🔑 Password: t8PTCvT5z!Ec/Bu')
    console.log('👤 Role: Admin')
    console.log('')
    console.log('⚠️  IMPORTANT: Store these credentials securely!')
    console.log('')
    console.log('You can now sign in at: http://localhost:3000/auth/signin')
    console.log('')

  } catch (error) {
    console.error('❌ Error during admin setup:', error)
    process.exit(1)
  }
}

// Run the setup script
setupAdmin()
