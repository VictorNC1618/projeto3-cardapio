import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // Check if current user is super_admin
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Sem permissão' }, { status: 403 });
    }

    const body = await request.json();
    const {
      name,
      slug,
      plan,
      owner_email,
      owner_name,
      owner_password,
      phone_whatsapp,
      address,
      description,
      is_active,
    } = body;

    // Validate required fields
    if (!name || !slug || !owner_email || !owner_name || !owner_password) {
      return NextResponse.json(
        { error: 'Campos obrigatórios faltando' },
        { status: 400 }
      );
    }

    if (owner_password.length < 6) {
      return NextResponse.json(
        { error: 'A senha deve ter pelo menos 6 caracteres' },
        { status: 400 }
      );
    }

    // Check if slug is already taken
    const { data: existingSlug } = await supabase
      .from('businesses')
      .select('id')
      .eq('slug', slug)
      .single();

    if (existingSlug) {
      return NextResponse.json(
        { error: 'Este slug já está em uso. Escolha outro.' },
        { status: 400 }
      );
    }

    // Use admin client to create the owner user
    const adminClient = createAdminClient();

    const { data: newUser, error: authError } =
      await adminClient.auth.admin.createUser({
        email: owner_email,
        password: owner_password,
        email_confirm: true,
        user_metadata: {
          full_name: owner_name,
        },
      });

    if (authError) {
      if (authError.message.includes('already been registered')) {
        return NextResponse.json(
          { error: 'Este email já está cadastrado.' },
          { status: 400 }
        );
      }
      throw authError;
    }

    if (!newUser.user) {
      throw new Error('Erro ao criar usuário');
    }

    // Ensure profile exists (in case trigger didn't fire)
    const { error: profileError } = await adminClient
      .from('profiles')
      .upsert({
        id: newUser.user.id,
        email: owner_email,
        full_name: owner_name,
        role: 'owner',
      }, { onConflict: 'id' });

    if (profileError) {
      console.error('Profile creation error:', profileError);
      // Don't fail — the trigger might have already created it
    }

    // Create the business linked to the new owner
    const { error: businessError } = await adminClient
      .from('businesses')
      .insert({
        owner_id: newUser.user.id,
        name,
        slug,
        plan: plan || 'essential',
        phone_whatsapp: phone_whatsapp || null,
        address: address || null,
        description: description || null,
        is_active: is_active ?? true,
        business_type: 'restaurant',
      });

    if (businessError) {
      // Rollback: delete the user we just created
      await adminClient.auth.admin.deleteUser(newUser.user.id);
      throw businessError;
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (err: unknown) {
    console.error('Error creating business:', err);
    const errorMessage = err instanceof Error ? err.message : 'Erro interno do servidor';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
