#!/bin/bash

# Setup script for Property Management System
echo "🏠 Property Management System Setup"
echo "=================================="
echo ""

# Check if .env.local exists
if [ ! -f ".env.local" ]; then
    echo "📝 Creating .env.local file..."
    cat > .env.local << EOL
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-here-replace-with-secure-random-string

# Supabase Configuration (replace with your actual values)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
EOL
    echo "✅ Created .env.local with template values"
    echo ""
    echo "⚠️  IMPORTANT: Update the following values in .env.local:"
    echo "   - NEXTAUTH_SECRET: Generate a secure random string"
    echo "   - NEXT_PUBLIC_SUPABASE_URL: Your Supabase project URL"
    echo "   - NEXT_PUBLIC_SUPABASE_ANON_KEY: Your Supabase anon key"
    echo "   - SUPABASE_SERVICE_ROLE_KEY: Your Supabase service role key"
    echo ""
else
    echo "✅ .env.local already exists"
fi

echo "🔧 Next steps:"
echo "1. Update .env.local with your actual Supabase credentials"
echo "2. Set up your Supabase database (run the SQL from database-schema.sql)"
echo "3. Run: npm run seed (to create demo users)"
echo "4. Run: npm run dev (to start the development server)"
echo ""
echo "🎯 Demo credentials after seeding:"
echo "   Admin: admin@example.com / demo123"
echo "   Agent: agent@example.com / demo123"
echo "   User: user@example.com / demo123"
