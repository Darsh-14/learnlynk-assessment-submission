'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

//I have defined INTERFACE here
interface Task {
  id: string
  type: string
  status: string
  related_id: string
  due_at: string
}

//I'm using MOCK client here
// In a real app, this shsll be: import { createClient } from '@/supabase/client'
const createClient = () => ({
  from: (_table: string) => ({
    select: async (_cols: string) => ({ data: [] as Task[], error: null }),
    update: (_updates: any) => ({
      eq: async (_col: string, _val: any) => ({ error: null })
    })
  })
})

export default function TodayTasks() {
  const supabase = createClient()
  const queryClient = useQueryClient()

  //Fetching
  const { data: tasks } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => {
      // We manually project the result here to tell TS what 'data' looks like
      const { data } = await supabase.from('tasks').select('*')
      return data as Task[] | null
    }
  })

  //Mutate
  const mutation = useMutation({
    mutationFn: async (id: string) => {
      return await supabase.from('tasks').update({ status: 'done' }).eq('id', id)
    },
    onMutate: async (id: string) => {
    
      await queryClient.cancelQueries({ queryKey: ['tasks'] })

      // Saving snapshot
      const previousTasks = queryClient.getQueryData<Task[]>(['tasks'])

      // UI is updated optimistically here
      if (previousTasks) {
        queryClient.setQueryData<Task[]>(['tasks'], (old) => 
          old ? old.filter((t) => t.id !== id) : []
        )
      }

      return { previousTasks }
    },
    
    onError: (_err, _id, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(['tasks'], context.previousTasks)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    }
  })

  return (
    <div>
        {/* Safe Optonal Chain */}
        {tasks?.map((task) => (
            <div key={task.id}>
                {task.type} 
                <button onClick={() => mutation.mutate(task.id)}>Complete</button>
            </div>
        ))}
    </div>
  )
}