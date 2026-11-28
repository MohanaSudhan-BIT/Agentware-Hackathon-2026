import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { type UserProfile, type AgentConfig } from '@/types/api'
import { Save, TestTube, User, Key, Bell, Palette, Cpu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { ToastProvider, ToastViewport } from '@/components/ui/toast'
import { Toaster } from '@/components/ui/toaster'
import { useUIStore } from '@/store/uiStore'

function ProfileForm() {
  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: api.getProfile,
  })

  const queryClient = useQueryClient()
  const [formData, setFormData] = useState<Partial<UserProfile>>({})

  const mutation = useMutation({
    mutationFn: (data: Partial<UserProfile>) => api.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] })
      useUIStore.getState().addToast({ type: 'success', title: 'Profile saved', duration: 3000 })
    },
    onError: () => useUIStore.getState().addToast({ type: 'error', title: 'Failed to save profile', duration: 3000 }),
  })

  if (isLoading) {
    return <div className="space-y-4 animate-pulse">{[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-muted rounded" />)}</div>
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }))
    } else if (type === 'number') {
      setFormData(prev => ({ ...prev, [name]: Number(value) }))
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
  }

  return (
    <TabsContent value="profile" className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" /> Profile</CardTitle>
          <CardDescription>Your personal information used for job applications</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" name="name" value={formData.name ?? profile?.name ?? ''} onChange={handleChange} placeholder="Alex Developer" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" value={formData.email ?? profile?.email ?? ''} onChange={handleChange} placeholder="alex@example.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" value={formData.phone ?? profile?.phone ?? ''} onChange={handleChange} placeholder="+1-555-0123" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="linkedin">LinkedIn</Label>
              <Input id="linkedin" name="linkedin" value={formData.linkedin ?? profile?.linkedin ?? ''} onChange={handleChange} placeholder="https://linkedin.com/in/alexdev" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="github">GitHub</Label>
              <Input id="github" name="github" value={formData.github ?? profile?.github ?? ''} onChange={handleChange} placeholder="https://github.com/alexdev" />
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="skills">Skills (comma-separated)</Label>
            <Input
              id="skills"
              name="skills"
              value={(formData.skills ?? profile?.skills)?.join(', ') ?? ''}
              onChange={(e) => setFormData(prev => ({ ...prev, skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))}
              placeholder="Python, TypeScript, React, PostgreSQL, AWS, Docker"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="experience_years">Years of Experience</Label>
              <Input id="experience_years" name="experience_years" type="number" value={formData.experience_years ?? profile?.experience_years ?? 0} onChange={handleChange} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="salary_min">Minimum Salary ($)</Label>
              <Input id="salary_min" name="salary_min" type="number" value={formData.salary_min ?? profile?.salary_min ?? 0} onChange={handleChange} placeholder="150000" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="preferred_locations">Preferred Locations (comma-separated)</Label>
            <Input
              id="preferred_locations"
              name="preferred_locations"
              value={(formData.preferred_locations ?? profile?.preferred_locations)?.join(', ') ?? ''}
              onChange={(e) => setFormData(prev => ({ ...prev, preferred_locations: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))}
              placeholder="San Francisco, Remote, New York"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="keywords">Keywords (comma-separated)</Label>
            <Input
              id="keywords"
              name="keywords"
              value={(formData.keywords ?? profile?.keywords)?.join(', ') ?? ''}
              onChange={(e) => setFormData(prev => ({ ...prev, keywords: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))}
              placeholder="backend, fullstack, AI, LLM, agent"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="exclude_keywords">Exclude Keywords (comma-separated)</Label>
            <Input
              id="exclude_keywords"
              name="exclude_keywords"
              value={(formData.exclude_keywords ?? profile?.exclude_keywords)?.join(', ') ?? ''}
              onChange={(e) => setFormData(prev => ({ ...prev, exclude_keywords: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))}
              placeholder="senior principal, staff, architect, management"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cover_letter_template">Cover Letter Template</Label>
            <textarea
              id="cover_letter_template"
              name="cover_letter_template"
              value={formData.cover_letter_template ?? profile?.cover_letter_template ?? ''}
              onChange={handleChange}
              className="w-full min-h-[120px] p-3 bg-input border border-border rounded-md text-foreground placeholder:text-muted-foreground font-mono text-sm resize-y"
              placeholder="Dear {company}, I'm excited about {role} because..."
            />
          </div>

          <Button onClick={() => mutation.mutate(formData)} disabled={mutation.isPending} className="gap-2">
            <Save className="h-4 w-4" />
            {mutation.isPending ? 'Saving...' : 'Save Profile'}
          </Button>
        </CardContent>
      </Card>
    </TabsContent>
  )
}

function ApiKeysForm() {
  const [openRouterKey, setOpenRouterKey] = useState('')
  const [testing, setTesting] = useState(false)

  const testMutation = useMutation({
    mutationFn: (key: string) => api.testOpenRouter(key),
    onSuccess: () => useUIStore.getState().addToast({ type: 'success', title: 'Connection successful', duration: 3000 }),
    onError: () => useUIStore.getState().addToast({ type: 'error', title: 'Connection failed', duration: 3000 }),
  })

  const handleTest = () => {
    if (openRouterKey.trim()) {
      setTesting(true)
      testMutation.mutate(openRouterKey, {
        onSettled: () => setTesting(false),
      })
    }
  }

  return (
    <TabsContent value="api" className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Key className="h-5 w-5" /> API Keys</CardTitle>
          <CardDescription>Configure API keys for LLM providers and job board access</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="openrouter">OpenRouter API Key</Label>
            <div className="flex gap-2">
              <Input
                id="openrouter"
                type="password"
                value={openRouterKey}
                onChange={e => setOpenRouterKey(e.target.value)}
                placeholder="sk-or-..."
                className="flex-1 font-mono"
              />
              <Button variant="outline" onClick={handleTest} disabled={testing || !openRouterKey.trim()} className="gap-1">
                <TestTube className="h-4 w-4" />
                {testing ? 'Testing...' : 'Test'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Get your key at <a href="https://openrouter.ai/keys" target="_blank" rel="noopener" className="underline hover:text-primary">openrouter.ai/keys</a></p>
          </div>

          <Separator />

          <div className="space-y-4">
            <h4 className="font-medium text-foreground">Job Board Sessions</h4>
            <p className="text-sm text-muted-foreground">Paste session cookies for authenticated access (optional - uses test accounts by default)</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="linkedin_cookie">LinkedIn Session Cookie</Label>
                <Input id="linkedin_cookie" type="password" placeholder="li_at=..." className="font-mono text-xs" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="indeed_cookie">Indeed Session Cookie</Label>
                <Input id="indeed_cookie" type="password" placeholder="INDEED_SESSION=..." className="font-mono text-xs" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  )
}

function PreferencesForm() {
  const { theme, setTheme, density, setDensity } = useUIStore()
  const [autoRefresh, setAutoRefresh] = useState(30)
  const [notifications, setNotifications] = useState(true)

  return (
    <TabsContent value="preferences" className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Palette className="h-5 w-5" /> Appearance</CardTitle>
          <CardDescription>Customize how the dashboard looks and behaves</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Theme</Label>
            <Select value={theme} onValueChange={setTheme as any}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="light">Light</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Density</Label>
            <Select value={density} onValueChange={setDensity as any}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="compact">Compact</SelectItem>
                <SelectItem value="comfortable">Comfortable</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Bell className="h-5 w-5" /> Notifications</CardTitle>
          <CardDescription>Configure when and how you receive updates</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Enable Notifications</p>
              <p className="text-sm text-muted-foreground">Receive toast notifications for job updates and agent events</p>
            </div>
            <Switch checked={notifications} onCheckedChange={setNotifications} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="auto_refresh">Auto-refresh Interval (seconds)</Label>
            <Input id="auto_refresh" type="number" value={autoRefresh} onChange={e => setAutoRefresh(Number(e.target.value))} min="10" max="300" step="10" />
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  )
}

function AgentConfigForm() {
  const { data: config, isLoading } = useQuery({
    queryKey: ['agent-config'],
    queryFn: api.getAgentConfig,
  })

  const queryClient = useQueryClient()
  const [formData, setFormData] = useState<Partial<AgentConfig>>({})

  const mutation = useMutation({
    mutationFn: (data: Partial<AgentConfig>) => api.updateAgentConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agent-config'] })
      useUIStore.getState().addToast({ type: 'success', title: 'Configuration saved', duration: 3000 })
    },
    onError: () => useUIStore.getState().addToast({ type: 'error', title: 'Failed to save config', duration: 3000 }),
  })

  if (isLoading) {
    return <div className="space-y-4 animate-pulse">{[1,2,3,4].map(i => <div key={i} className="h-12 bg-muted rounded" />)}</div>
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    if (type === 'number') {
      setFormData(prev => ({ ...prev, [name]: Number(value) }))
    } else if (type === 'range') {
      setFormData(prev => ({ ...prev, [name]: Number(value) }))
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
  }

  return (
    <TabsContent value="agent" className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Cpu className="h-5 w-5" /> Agent Configuration</CardTitle>
          <CardDescription>Configure the agent's behavior, model, and search parameters</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              <Select value={formData.model ?? config?.model ?? 'gpt-4o-mini'} onValueChange={v => setFormData(prev => ({ ...prev, model: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="gpt-4o-mini">GPT-4o Mini</SelectItem>
                  <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                  <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                  <SelectItem value="claude-3-5-sonnet">Claude 3.5 Sonnet</SelectItem>
                  <SelectItem value="claude-3-haiku">Claude 3 Haiku</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="temperature">Temperature</Label>
              <div className="flex items-center gap-3">
                <Input id="temperature" name="temperature" type="range" min="0" max="1" step="0.1" value={formData.temperature ?? config?.temperature ?? 0.3} onChange={handleChange} className="flex-1" />
                <span className="text-sm text-muted-foreground font-mono w-10 text-right">
                  {(formData.temperature ?? config?.temperature ?? 0.3).toFixed(1)}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="max_tokens">Max Tokens</Label>
              <Input id="max_tokens" name="max_tokens" type="number" value={formData.max_tokens ?? config?.max_tokens ?? 4096} onChange={handleChange} min="512" max="8192" step="512" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="score_threshold">Score Threshold</Label>
              <div className="flex items-center gap-3">
                <Input id="score_threshold" name="score_threshold" type="range" min="0" max="1" step="0.05" value={formData.score_threshold ?? config?.score_threshold ?? 0.7} onChange={handleChange} className="flex-1" />
                <span className="text-sm text-muted-foreground font-mono w-10 text-right">
                  {(formData.score_threshold ?? config?.score_threshold ?? 0.7).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="max_jobs_per_run">Max Jobs per Run</Label>
              <Input id="max_jobs_per_run" name="max_jobs_per_run" type="number" value={formData.max_jobs_per_run ?? config?.max_jobs_per_run ?? 10} onChange={handleChange} min="1" max="100" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="schedule_cron">Schedule (Cron)</Label>
              <Input id="schedule_cron" name="schedule_cron" value={formData.schedule_cron ?? config?.schedule_cron ?? '0 9,13,17 * * 1-5'} onChange={handleChange} placeholder="0 9,13,17 * * 1-5" className="font-mono" />
              <p className="text-xs text-muted-foreground">Runs at 9AM, 1PM, 5PM on weekdays</p>
            </div>
          </div>

          <Button onClick={() => mutation.mutate(formData)} disabled={mutation.isPending} className="gap-2">
            <Save className="h-4 w-4" />
            {mutation.isPending ? 'Saving...' : 'Save Configuration'}
          </Button>
        </CardContent>
      </Card>
    </TabsContent>
  )
}

export function Settings() {
  return (
    <ToastProvider>
      <div className="space-y-6 animate-in">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-mono font-bold text-foreground">Settings</h1>
            <p className="text-muted-foreground mt-1">Configure your profile, API keys, preferences, and agent behavior</p>
          </div>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="profile"><User className="h-4 w-4 mr-2" /> Profile</TabsTrigger>
            <TabsTrigger value="api"><Key className="h-4 w-4 mr-2" /> API Keys</TabsTrigger>
            <TabsTrigger value="preferences"><Palette className="h-4 w-4 mr-2" /> Preferences</TabsTrigger>
            <TabsTrigger value="agent"><Cpu className="h-4 w-4 mr-2" /> Agent Config</TabsTrigger>
          </TabsList>

          <ProfileForm />
          <ApiKeysForm />
          <PreferencesForm />
          <AgentConfigForm />
        </Tabs>
      </div>
      <Toaster />
      <ToastViewport />
    </ToastProvider>
  )
}