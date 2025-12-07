import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

declare const Deno: any;

serve(async (req: Request) => {
  try {
    // Parse Input
    const { application_id, task_type, due_at } = await req.json()

    // Validation
    const validTypes = ['call', 'email', 'review']
    if (!validTypes.includes(task_type)) {
      throw new Error("Invalid task type")
    }

    if (new Date(due_at) <= new Date()) {
      throw new Error("due_at must be in the future")
    }

    // Initialize Supabase Admin Client
    // Using the Service Role key here specifically to bypass RLS policies.
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Inserting Task
    const { data, error } = await supabaseAdmin
      .from('tasks')
      .insert({
        related_id: application_id,
        type: task_type,
        due_at: due_at,
        // tenant_id: (In a real app, fetching from the app_id)
      })
      .select()
      .single()

    if (error) throw error

    // Emit Realtime Event
    const channel = supabaseAdmin.channel('realtime')
    await channel.send({
      type: 'broadcast',
      event: 'task.created',
      payload: { task: data }
    })

    // Return Sucess
    return new Response(
      JSON.stringify({ success: true, task_id: data.id }),
      { headers: { "Content-Type": "application/json" }, status: 200 }
    )

  } catch (err: unknown) {
  
    const message = err instanceof Error ? err.message : String(err)
    
    return new Response(
      JSON.stringify({ error: message }), 
      { headers: { "Content-Type": "application/json" }, status: 400 }
    )
  }
})