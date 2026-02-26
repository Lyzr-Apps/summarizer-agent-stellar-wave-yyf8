'use client'

import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  FiMail,
  FiHash,
  FiCheckSquare,
  FiSettings,
  FiRefreshCw,
  FiChevronDown,
  FiChevronUp,
  FiClock,
  FiAlertCircle,
  FiFileText,
  FiUsers,
  FiMessageSquare,
  FiCalendar,
  FiZap,
  FiActivity,
  FiInbox,
  FiArrowRight,
  FiCheck,
  FiCircle,
  FiInfo,
  FiX
} from 'react-icons/fi'

// ====== CONSTANTS ======
const AGENT_ID = '69a019f3d43403a91b3328b8'

const AGENTS = [
  { id: '69a019f3d43403a91b3328b8', name: 'Digest Coordinator', role: 'Manager - orchestrates all sub-agents' },
  { id: '69a019cd92d75158491bbaca', name: 'Gmail Summary Agent', role: 'Fetches and summarizes email threads' },
  { id: '69a019ced3c3061698671874', name: 'Slack Summary Agent', role: 'Summarizes Slack channel activity' },
  { id: '69a019b6d3c306169867186e', name: 'To-Do Extraction Agent', role: 'Extracts actionable tasks from summaries' },
]

// ====== SAMPLE DATA ======
const SAMPLE_DATA = {
  digest_summary: "Today's digest includes 5 email threads across 3 participants and 3 Slack channels with 47 total messages. 6 action items have been identified, with 2 marked as high priority requiring immediate attention.",
  email_summaries: [
    {
      thread_id: '18abc123def',
      subject: 'Q1 Planning Meeting - Final Budget Review',
      participants: ['alice@company.com', 'bob@company.com', 'carol@company.com'],
      date: '2026-02-26',
      summary: 'The team discussed Q1 planning objectives, resource allocation, and finalized the budget for the upcoming quarter. Key decisions were made regarding project priorities.',
      key_points: ['Budget approved for new analytics project', 'Timeline set for March 15 delivery', 'Engineering headcount increased by 2'],
      action_items: ['Submit revised budget by Friday', 'Schedule follow-up with finance team'],
      urgency: 'high',
    },
    {
      thread_id: '18abc456ghi',
      subject: 'Design Review: Mobile App Redesign',
      participants: ['dave@company.com', 'eve@company.com'],
      date: '2026-02-26',
      summary: 'Design team shared mockups for the mobile app redesign. Feedback requested on navigation patterns and color scheme updates.',
      key_points: ['New bottom navigation proposed', 'Dark mode support added', 'Accessibility improvements included'],
      action_items: ['Provide design feedback by Wednesday'],
      urgency: 'medium',
    },
    {
      thread_id: '18abc789jkl',
      subject: 'Weekly Status Update - Infrastructure',
      participants: ['frank@company.com'],
      date: '2026-02-25',
      summary: 'Routine infrastructure status update. All systems operating normally. Planned maintenance window scheduled for this weekend.',
      key_points: ['99.9% uptime achieved', 'Database migration completed successfully'],
      action_items: [],
      urgency: 'low',
    },
  ],
  channel_summaries: [
    {
      channel_name: '#engineering',
      message_count: 47,
      summary: 'Active discussion about CI/CD pipeline improvements, code review process updates, and the upcoming deployment of the v2.5 release.',
      key_discussions: ['CI/CD pipeline optimization for faster builds', 'New code review checklist proposal', 'v2.5 deployment schedule'],
      decisions_made: ['Adopt automated testing for all PRs', 'Move to trunk-based development'],
      action_items: ['Set up staging environment by EOW', 'Draft code review guidelines document'],
    },
    {
      channel_name: '#product',
      message_count: 23,
      summary: 'Product roadmap discussion for Q2, feature prioritization, and customer feedback review from recent user interviews.',
      key_discussions: ['Q2 roadmap priorities', 'Customer interview insights'],
      decisions_made: ['Prioritize search improvements in Q2'],
      action_items: ['Create Q2 roadmap presentation'],
    },
    {
      channel_name: '#general',
      message_count: 12,
      summary: 'Team announcements including upcoming company all-hands meeting and new hire introductions.',
      key_discussions: ['All-hands meeting agenda', 'Team building event planning'],
      decisions_made: [],
      action_items: [],
    },
  ],
  todo_items: [
    {
      task: 'Submit revised budget proposal',
      priority: 'High',
      source: 'Email',
      source_detail: 'Q1 Planning Meeting',
      deadline: '2026-02-28',
      context: 'CFO requested updated numbers before board meeting next week',
    },
    {
      task: 'Schedule follow-up with finance team',
      priority: 'High',
      source: 'Email',
      source_detail: 'Q1 Planning Meeting',
      deadline: '2026-02-27',
      context: 'Need to align on resource allocation before budget submission',
    },
    {
      task: 'Provide design feedback on mobile app redesign',
      priority: 'Medium',
      source: 'Email',
      source_detail: 'Design Review: Mobile App Redesign',
      deadline: '2026-02-28',
      context: 'Design team needs feedback to proceed with development sprint',
    },
    {
      task: 'Set up staging environment',
      priority: 'Medium',
      source: 'Slack',
      source_detail: '#engineering',
      deadline: 'End of week',
      context: 'Required for new CI/CD pipeline testing and v2.5 deployment',
    },
    {
      task: 'Draft code review guidelines document',
      priority: 'Low',
      source: 'Slack',
      source_detail: '#engineering',
      deadline: 'Next week',
      context: 'Team agreed to formalize the review process',
    },
    {
      task: 'Create Q2 roadmap presentation',
      priority: 'Medium',
      source: 'Slack',
      source_detail: '#product',
      deadline: '2026-03-05',
      context: 'Needed for upcoming all-hands meeting',
    },
  ],
}

// ====== TYPES ======
interface EmailSummary {
  thread_id: string
  subject: string
  participants: string[]
  date: string
  summary: string
  key_points: string[]
  action_items: string[]
  urgency: string
}

interface ChannelSummary {
  channel_name: string
  message_count: number
  summary: string
  key_discussions: string[]
  decisions_made: string[]
  action_items: string[]
}

interface TodoItem {
  task: string
  priority: string
  source: string
  source_detail: string
  deadline: string
  context: string
}

interface DigestData {
  digest_summary: string
  email_summaries: EmailSummary[]
  channel_summaries: ChannelSummary[]
  todo_items: TodoItem[]
}

// ====== HELPERS ======

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getUrgencyBadge(urgency: string) {
  const u = (urgency ?? '').toLowerCase()
  if (u === 'high') return <Badge variant="destructive" className="text-xs font-medium">High</Badge>
  if (u === 'medium') return <Badge className="text-xs font-medium bg-amber-500/15 text-amber-700 border-amber-300 hover:bg-amber-500/25">Medium</Badge>
  return <Badge className="text-xs font-medium bg-emerald-500/15 text-emerald-700 border-emerald-300 hover:bg-emerald-500/25">Low</Badge>
}

function getPriorityBadge(priority: string) {
  const p = (priority ?? '').toLowerCase()
  if (p === 'high') return <Badge variant="destructive" className="text-xs font-medium">High</Badge>
  if (p === 'medium') return <Badge className="text-xs font-medium bg-amber-500/15 text-amber-700 border-amber-300 hover:bg-amber-500/25">Medium</Badge>
  return <Badge className="text-xs font-medium bg-emerald-500/15 text-emerald-700 border-emerald-300 hover:bg-emerald-500/25">Low</Badge>
}

function getSourceBadge(source: string) {
  const s = (source ?? '').toLowerCase()
  if (s === 'email') return <Badge variant="outline" className="text-xs gap-1"><FiMail className="h-3 w-3" />Email</Badge>
  if (s === 'slack') return <Badge variant="outline" className="text-xs gap-1"><FiHash className="h-3 w-3" />Slack</Badge>
  return <Badge variant="outline" className="text-xs">{source}</Badge>
}

function parseDigestResponse(result: any): DigestData | null {
  let parsed = result?.response?.result

  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed)
    } catch {
      const jsonMatch = parsed.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        try { parsed = JSON.parse(jsonMatch[0]) } catch { /* ignore */ }
      }
    }
  }

  if (!parsed || (typeof parsed === 'object' && Object.keys(parsed).length === 0)) {
    const rawMsg = result?.response?.message || result?.raw_response
    if (typeof rawMsg === 'string') {
      try {
        parsed = JSON.parse(rawMsg)
      } catch {
        const jsonMatch = rawMsg?.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          try { parsed = JSON.parse(jsonMatch[0]) } catch { /* ignore */ }
        }
      }
    }
  }

  if (!parsed) return null

  return {
    digest_summary: parsed?.digest_summary ?? '',
    email_summaries: Array.isArray(parsed?.email_summaries) ? parsed.email_summaries : [],
    channel_summaries: Array.isArray(parsed?.channel_summaries) ? parsed.channel_summaries : [],
    todo_items: Array.isArray(parsed?.todo_items) ? parsed.todo_items : [],
  }
}

// ====== INLINE COMPONENTS ======

function LoadingSkeleton() {
  return (
    <div className="space-y-8 p-4 md:p-6">
      <div className="space-y-3">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-5 w-40" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-5 w-36" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-28 w-full rounded-lg" />
          <Skeleton className="h-28 w-full rounded-lg" />
        </div>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-16 w-full rounded-lg" />
        <Skeleton className="h-16 w-full rounded-lg" />
        <Skeleton className="h-16 w-full rounded-lg" />
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 px-4 text-center">
      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-6">
        <FiInbox className="h-10 w-10 text-muted-foreground" />
      </div>
      <h2 className="font-serif text-2xl font-semibold text-foreground mb-3">Your Daily Digest Awaits</h2>
      <p className="text-muted-foreground text-sm max-w-md leading-relaxed mb-2">
        Click the <strong className="text-foreground">Generate Daily Digest</strong> button above to fetch and summarize your latest email threads and Slack conversations.
      </p>
      <p className="text-muted-foreground text-xs max-w-sm">
        The coordinator agent will gather data from Gmail and Slack, then extract actionable to-do items for you.
      </p>
      <div className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
        <FiArrowRight className="h-3 w-3" />
        <span>Customize filters in Settings before generating</span>
      </div>
    </div>
  )
}

function DigestSummaryCard({ summary }: { summary: string }) {
  if (!summary) return null
  return (
    <Card className="shadow-md border-border bg-card">
      <CardContent className="pt-5 pb-4 px-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
            <FiFileText className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-serif text-sm font-semibold text-foreground mb-1">Daily Summary</h3>
            <div className="text-sm text-muted-foreground leading-relaxed">{renderMarkdown(summary)}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function EmailCard({ email, expanded, onToggle }: { email: EmailSummary; expanded: boolean; onToggle: () => void }) {
  const participants = Array.isArray(email?.participants) ? email.participants : []
  const keyPoints = Array.isArray(email?.key_points) ? email.key_points : []
  const actionItems = Array.isArray(email?.action_items) ? email.action_items : []

  return (
    <Card className="shadow-md border-border bg-card hover:shadow-lg transition-shadow duration-200 cursor-pointer" onClick={onToggle}>
      <CardContent className="pt-4 pb-3 px-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h4 className="font-semibold text-sm text-foreground truncate max-w-[280px] md:max-w-none">{email?.subject ?? 'Untitled'}</h4>
              {getUrgencyBadge(email?.urgency ?? 'low')}
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2 flex-wrap">
              <span className="flex items-center gap-1">
                <FiUsers className="h-3 w-3" />
                {participants.length > 0 ? participants.join(', ') : 'No participants'}
              </span>
              <span className="flex items-center gap-1">
                <FiCalendar className="h-3 w-3" />
                {email?.date ?? 'No date'}
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">{email?.summary ?? ''}</p>
          </div>
          <Button variant="ghost" size="sm" className="flex-shrink-0 h-8 w-8 p-0" onClick={(e) => { e.stopPropagation(); onToggle(); }}>
            {expanded ? <FiChevronUp className="h-4 w-4" /> : <FiChevronDown className="h-4 w-4" />}
          </Button>
        </div>

        {expanded && (
          <div className="mt-3 pt-3 border-t border-border space-y-3">
            {keyPoints.length > 0 && (
              <div>
                <h5 className="text-xs font-semibold text-foreground uppercase tracking-wide mb-1.5">Key Points</h5>
                <ul className="space-y-1">
                  {keyPoints.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <FiCheck className="h-3 w-3 mt-1 text-primary flex-shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {actionItems.length > 0 && (
              <div>
                <h5 className="text-xs font-semibold text-foreground uppercase tracking-wide mb-1.5">Action Items</h5>
                <ul className="space-y-1">
                  {actionItems.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <FiArrowRight className="h-3 w-3 mt-1 text-accent flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {keyPoints.length === 0 && actionItems.length === 0 && (
              <p className="text-xs text-muted-foreground italic">No additional details available.</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function SlackCard({ channel, expanded, onToggle }: { channel: ChannelSummary; expanded: boolean; onToggle: () => void }) {
  const keyDiscussions = Array.isArray(channel?.key_discussions) ? channel.key_discussions : []
  const decisionsMade = Array.isArray(channel?.decisions_made) ? channel.decisions_made : []
  const actionItems = Array.isArray(channel?.action_items) ? channel.action_items : []

  return (
    <Card className="shadow-md border-border bg-card hover:shadow-lg transition-shadow duration-200 cursor-pointer" onClick={onToggle}>
      <CardContent className="pt-4 pb-3 px-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h4 className="font-semibold text-sm text-foreground flex items-center gap-1">
                <FiHash className="h-3.5 w-3.5 text-primary" />
                {(channel?.channel_name ?? '').replace(/^#/, '')}
              </h4>
              <Badge variant="secondary" className="text-xs">
                <FiMessageSquare className="h-3 w-3 mr-1" />
                {channel?.message_count ?? 0} messages
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mt-1">{channel?.summary ?? ''}</p>
          </div>
          <Button variant="ghost" size="sm" className="flex-shrink-0 h-8 w-8 p-0" onClick={(e) => { e.stopPropagation(); onToggle(); }}>
            {expanded ? <FiChevronUp className="h-4 w-4" /> : <FiChevronDown className="h-4 w-4" />}
          </Button>
        </div>

        {expanded && (
          <div className="mt-3 pt-3 border-t border-border space-y-3">
            {keyDiscussions.length > 0 && (
              <div>
                <h5 className="text-xs font-semibold text-foreground uppercase tracking-wide mb-1.5">Key Discussions</h5>
                <ul className="space-y-1">
                  {keyDiscussions.map((disc, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <FiMessageSquare className="h-3 w-3 mt-1 text-primary flex-shrink-0" />
                      <span>{disc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {decisionsMade.length > 0 && (
              <div>
                <h5 className="text-xs font-semibold text-foreground uppercase tracking-wide mb-1.5">Decisions Made</h5>
                <ul className="space-y-1">
                  {decisionsMade.map((dec, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <FiCheck className="h-3 w-3 mt-1 text-emerald-600 flex-shrink-0" />
                      <span>{dec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {actionItems.length > 0 && (
              <div>
                <h5 className="text-xs font-semibold text-foreground uppercase tracking-wide mb-1.5">Action Items</h5>
                <ul className="space-y-1">
                  {actionItems.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <FiArrowRight className="h-3 w-3 mt-1 text-accent flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {keyDiscussions.length === 0 && decisionsMade.length === 0 && actionItems.length === 0 && (
              <p className="text-xs text-muted-foreground italic">No additional details available.</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function TodoItemRow({
  item,
  checked,
  onToggle,
}: {
  item: TodoItem
  checked: boolean
  onToggle: () => void
}) {
  const [showContext, setShowContext] = useState(false)

  return (
    <div className={cn('group rounded-lg border border-border bg-card p-3 shadow-sm transition-all duration-200 hover:shadow-md', checked && 'opacity-60')}>
      <div className="flex items-start gap-3">
        <Checkbox
          checked={checked}
          onCheckedChange={onToggle}
          className="mt-0.5 flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn('text-sm font-medium text-foreground', checked && 'line-through text-muted-foreground')}>
              {item?.task ?? 'Untitled task'}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {getPriorityBadge(item?.priority ?? 'low')}
            {getSourceBadge(item?.source ?? '')}
            {item?.source_detail && (
              <span className="text-xs text-muted-foreground">{item.source_detail}</span>
            )}
            {item?.deadline && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <FiClock className="h-3 w-3" />
                {item.deadline}
              </span>
            )}
          </div>
          {item?.context && (
            <div className="mt-1.5">
              <button
                onClick={(e) => { e.stopPropagation(); setShowContext(!showContext); }}
                className="text-xs text-primary hover:text-primary/80 flex items-center gap-1 transition-colors"
              >
                <FiInfo className="h-3 w-3" />
                {showContext ? 'Hide context' : 'Show context'}
              </button>
              {showContext && (
                <p className="text-xs text-muted-foreground mt-1 pl-4 border-l-2 border-border">{item.context}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function AgentStatusPanel({ activeAgentId, loading }: { activeAgentId: string | null; loading: boolean }) {
  return (
    <Card className="shadow-md border-border bg-card">
      <CardHeader className="pb-3 pt-4 px-4">
        <CardTitle className="text-sm font-serif font-semibold flex items-center gap-2">
          <FiActivity className="h-4 w-4 text-primary" />
          Agent Status
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-0">
        <div className="space-y-2">
          {AGENTS.map((agent) => {
            const isActive = loading && activeAgentId === agent.id
            const isManager = agent.id === AGENT_ID
            return (
              <div key={agent.id} className="flex items-center gap-2 text-xs">
                <div className={cn('w-2 h-2 rounded-full flex-shrink-0', isActive ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/30')} />
                <span className={cn('font-medium', isActive ? 'text-foreground' : 'text-muted-foreground')}>
                  {agent.name}
                </span>
                {isManager && <Badge variant="outline" className="text-[10px] h-4 px-1.5">Manager</Badge>}
              </div>
            )
          })}
        </div>
        <p className="text-[10px] text-muted-foreground mt-2 leading-relaxed">
          Only the Digest Coordinator is called directly. It orchestrates the sub-agents automatically.
        </p>
      </CardContent>
    </Card>
  )
}

// ====== ERROR BOUNDARY ======
class PageErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ====== MAIN PAGE ======
export default function Page() {
  // Core state
  const [digestData, setDigestData] = useState<DigestData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasGenerated, setHasGenerated] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Settings state
  const [emailFilter, setEmailFilter] = useState('newer_than:1d')
  const [slackChannels, setSlackChannels] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)

  // UI state
  const [sampleMode, setSampleMode] = useState(false)
  const [expandedEmails, setExpandedEmails] = useState<Record<string, boolean>>({})
  const [expandedChannels, setExpandedChannels] = useState<Record<string, boolean>>({})
  const [completedTodos, setCompletedTodos] = useState<Record<string, boolean>>({})
  const [activeTab, setActiveTab] = useState('emails')

  // Current display data
  const displayData = useMemo(() => {
    if (sampleMode) return SAMPLE_DATA
    return digestData
  }, [sampleMode, digestData])

  const emailSummaries = useMemo(() => {
    return Array.isArray(displayData?.email_summaries) ? displayData.email_summaries : []
  }, [displayData])

  const channelSummaries = useMemo(() => {
    return Array.isArray(displayData?.channel_summaries) ? displayData.channel_summaries : []
  }, [displayData])

  const todoItems = useMemo(() => {
    return Array.isArray(displayData?.todo_items) ? displayData.todo_items : []
  }, [displayData])

  // Count stats
  const totalEmails = emailSummaries.length
  const totalChannels = channelSummaries.length
  const totalTodos = todoItems.length
  const completedCount = Object.values(completedTodos).filter(Boolean).length

  const handleGenerate = useCallback(async () => {
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    try {
      const message = `Generate my daily digest. Email filter: ${emailFilter || 'newer_than:1d'}. Slack channels to monitor: ${slackChannels || 'all available channels'}.`
      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        const parsed = parseDigestResponse(result)
        if (parsed) {
          setDigestData(parsed)
          setHasGenerated(true)
          setExpandedEmails({})
          setExpandedChannels({})
          setCompletedTodos({})
        } else {
          setError('Unable to parse the digest response. The agent may have returned an unexpected format.')
        }
      } else {
        setError(result?.error ?? result?.response?.message ?? 'Failed to generate digest. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [emailFilter, slackChannels])

  const toggleEmail = useCallback((threadId: string) => {
    setExpandedEmails((prev) => ({ ...prev, [threadId]: !prev[threadId] }))
  }, [])

  const toggleChannel = useCallback((channelName: string) => {
    setExpandedChannels((prev) => ({ ...prev, [channelName]: !prev[channelName] }))
  }, [])

  const toggleTodo = useCallback((idx: number) => {
    setCompletedTodos((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }, [])

  const showContent = (hasGenerated && digestData) || sampleMode

  return (
    <PageErrorBoundary>
      <TooltipProvider>
        <div className="min-h-screen bg-background text-foreground">
          {/* ====== HEADER ====== */}
          <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-sm border-b border-border shadow-sm">
            <div className="max-w-6xl mx-auto px-4 md:px-6 h-14 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <FiZap className="h-4 w-4 text-primary-foreground" />
                </div>
                <h1 className="font-serif text-lg font-semibold text-foreground tracking-tight">TaskFlow</h1>
              </div>

              <div className="flex items-center gap-2">
                {/* Sample Data Toggle */}
                <div className="flex items-center gap-2 mr-2">
                  <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none">Sample Data</Label>
                  <Switch
                    id="sample-toggle"
                    checked={sampleMode}
                    onCheckedChange={setSampleMode}
                  />
                </div>

                <Separator orientation="vertical" className="h-6" />

                {/* Settings Button */}
                <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <FiSettings className="h-4 w-4" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent className="w-[340px] sm:w-[380px]">
                    <SheetHeader>
                      <SheetTitle className="font-serif">Digest Settings</SheetTitle>
                    </SheetHeader>
                    <div className="mt-6 space-y-6">
                      <div className="space-y-2">
                        <Label htmlFor="email-filter" className="text-sm font-medium">Email Filter (Gmail Query)</Label>
                        <Input
                          id="email-filter"
                          placeholder="newer_than:1d"
                          value={emailFilter}
                          onChange={(e) => setEmailFilter(e.target.value)}
                          className="text-sm"
                        />
                        <p className="text-xs text-muted-foreground">Use Gmail search syntax. Default: newer_than:1d</p>
                      </div>
                      <Separator />
                      <div className="space-y-2">
                        <Label htmlFor="slack-channels" className="text-sm font-medium">Slack Channels</Label>
                        <Input
                          id="slack-channels"
                          placeholder="#engineering, #product, #general"
                          value={slackChannels}
                          onChange={(e) => setSlackChannels(e.target.value)}
                          className="text-sm"
                        />
                        <p className="text-xs text-muted-foreground">Comma-separated channel names. Leave blank for all channels.</p>
                      </div>
                      <Separator />
                      <Button
                        onClick={() => setSettingsOpen(false)}
                        className="w-full"
                        size="sm"
                      >
                        Save Settings
                      </Button>
                    </div>
                  </SheetContent>
                </Sheet>

                {/* Generate / Regenerate Button */}
                <Button
                  onClick={handleGenerate}
                  disabled={loading}
                  size="sm"
                  className="gap-1.5 text-sm font-medium"
                >
                  {loading ? (
                    <>
                      <FiRefreshCw className="h-3.5 w-3.5 animate-spin" />
                      <span className="hidden sm:inline">Generating...</span>
                    </>
                  ) : hasGenerated ? (
                    <>
                      <FiRefreshCw className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Regenerate</span>
                    </>
                  ) : (
                    <>
                      <FiZap className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Generate Daily Digest</span>
                      <span className="sm:hidden">Generate</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </header>

          {/* ====== MAIN CONTENT ====== */}
          <main className="max-w-6xl mx-auto px-4 md:px-6 py-6">
            {/* Loading State */}
            {loading && (
              <div>
                <div className="flex items-center justify-center gap-2 mb-6 text-sm text-muted-foreground">
                  <FiRefreshCw className="h-4 w-4 animate-spin text-primary" />
                  <span>Fetching your emails and Slack messages...</span>
                </div>
                <LoadingSkeleton />
              </div>
            )}

            {/* Error State */}
            {error && !loading && (
              <div className="mb-6 p-4 rounded-lg border border-destructive/30 bg-destructive/5">
                <div className="flex items-start gap-3">
                  <FiAlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-destructive mb-1">Error Generating Digest</h3>
                    <p className="text-sm text-muted-foreground">{error}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleGenerate}
                      className="mt-3 gap-1.5"
                    >
                      <FiRefreshCw className="h-3.5 w-3.5" />
                      Retry
                    </Button>
                  </div>
                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setError(null)}>
                    <FiX className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}

            {/* Empty State */}
            {!loading && !showContent && <EmptyState />}

            {/* Content */}
            {!loading && showContent && displayData && (
              <div className="space-y-6">
                {/* Digest Summary */}
                <DigestSummaryCard summary={displayData.digest_summary ?? ''} />

                {/* Stats Bar */}
                <div className="grid grid-cols-3 gap-3">
                  <Card className="shadow-sm border-border bg-card">
                    <CardContent className="p-3 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <FiMail className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-lg font-semibold text-foreground leading-none">{totalEmails}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Email Threads</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="shadow-sm border-border bg-card">
                    <CardContent className="p-3 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <FiHash className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-lg font-semibold text-foreground leading-none">{totalChannels}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Slack Channels</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="shadow-sm border-border bg-card">
                    <CardContent className="p-3 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <FiCheckSquare className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-lg font-semibold text-foreground leading-none">{completedCount}/{totalTodos}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Tasks Done</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Tabbed Content */}
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="w-full justify-start bg-muted/50 p-1 rounded-lg">
                    <TabsTrigger value="emails" className="gap-1.5 text-sm data-[state=active]:shadow-sm">
                      <FiMail className="h-3.5 w-3.5" />
                      Email Digest
                      {totalEmails > 0 && <Badge variant="secondary" className="text-[10px] h-4 px-1.5 ml-1">{totalEmails}</Badge>}
                    </TabsTrigger>
                    <TabsTrigger value="slack" className="gap-1.5 text-sm data-[state=active]:shadow-sm">
                      <FiHash className="h-3.5 w-3.5" />
                      Slack Digest
                      {totalChannels > 0 && <Badge variant="secondary" className="text-[10px] h-4 px-1.5 ml-1">{totalChannels}</Badge>}
                    </TabsTrigger>
                    <TabsTrigger value="todos" className="gap-1.5 text-sm data-[state=active]:shadow-sm">
                      <FiCheckSquare className="h-3.5 w-3.5" />
                      To-Do List
                      {totalTodos > 0 && <Badge variant="secondary" className="text-[10px] h-4 px-1.5 ml-1">{totalTodos}</Badge>}
                    </TabsTrigger>
                  </TabsList>

                  {/* Email Digest Tab */}
                  <TabsContent value="emails" className="mt-4">
                    {emailSummaries.length === 0 ? (
                      <Card className="shadow-sm border-border bg-card">
                        <CardContent className="py-10 text-center">
                          <FiMail className="h-8 w-8 mx-auto text-muted-foreground/40 mb-3" />
                          <p className="text-sm text-muted-foreground">No email summaries available.</p>
                        </CardContent>
                      </Card>
                    ) : (
                      <ScrollArea className="max-h-[600px]">
                        <div className="space-y-3 pr-2">
                          {emailSummaries.map((email, idx) => (
                            <EmailCard
                              key={email?.thread_id ?? idx}
                              email={email}
                              expanded={!!expandedEmails[email?.thread_id ?? idx]}
                              onToggle={() => toggleEmail(email?.thread_id ?? String(idx))}
                            />
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </TabsContent>

                  {/* Slack Digest Tab */}
                  <TabsContent value="slack" className="mt-4">
                    {channelSummaries.length === 0 ? (
                      <Card className="shadow-sm border-border bg-card">
                        <CardContent className="py-10 text-center">
                          <FiHash className="h-8 w-8 mx-auto text-muted-foreground/40 mb-3" />
                          <p className="text-sm text-muted-foreground">No Slack channel summaries available.</p>
                        </CardContent>
                      </Card>
                    ) : (
                      <ScrollArea className="max-h-[600px]">
                        <div className="space-y-3 pr-2">
                          {channelSummaries.map((channel, idx) => (
                            <SlackCard
                              key={channel?.channel_name ?? idx}
                              channel={channel}
                              expanded={!!expandedChannels[channel?.channel_name ?? idx]}
                              onToggle={() => toggleChannel(channel?.channel_name ?? String(idx))}
                            />
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </TabsContent>

                  {/* To-Do List Tab */}
                  <TabsContent value="todos" className="mt-4">
                    {todoItems.length === 0 ? (
                      <Card className="shadow-sm border-border bg-card">
                        <CardContent className="py-10 text-center">
                          <FiCheckSquare className="h-8 w-8 mx-auto text-muted-foreground/40 mb-3" />
                          <p className="text-sm text-muted-foreground">No to-do items extracted.</p>
                        </CardContent>
                      </Card>
                    ) : (
                      <ScrollArea className="max-h-[600px]">
                        <div className="space-y-2 pr-2">
                          {todoItems.map((item, idx) => (
                            <TodoItemRow
                              key={idx}
                              item={item}
                              checked={!!completedTodos[idx]}
                              onToggle={() => toggleTodo(idx)}
                            />
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                    {todoItems.length > 0 && (
                      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground px-1">
                        <span>{completedCount} of {totalTodos} tasks completed</span>
                        {completedCount > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs h-7 px-2"
                            onClick={() => setCompletedTodos({})}
                          >
                            Clear completed
                          </Button>
                        )}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>

                {/* Agent Status */}
                <AgentStatusPanel activeAgentId={activeAgentId} loading={loading} />
              </div>
            )}

            {/* Agent Status when idle/empty */}
            {!loading && !showContent && (
              <div className="mt-8">
                <AgentStatusPanel activeAgentId={activeAgentId} loading={loading} />
              </div>
            )}
          </main>
        </div>
      </TooltipProvider>
    </PageErrorBoundary>
  )
}
