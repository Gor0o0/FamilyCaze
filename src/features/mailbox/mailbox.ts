export const mailboxFolders = ['Inbox', 'System', 'Rewards', 'Invites', 'Archive'] as const
export type MailboxFolder = typeof mailboxFolders[number]
type Message = {
  id: string
  title: string
  summary: string
  date: string
  folder: Exclude<MailboxFolder, 'Inbox' | 'Archive'>
  initiallyUnread?: boolean
}

export const mailboxMessages: readonly Message[] = [
  { id: 'daily-reward', title: 'Daily Reward', summary: 'Check the login calendar for daily rewards.', date: 'Today', folder: 'Rewards', initiallyUnread: true },
  { id: 'winter-festival', title: 'Event: Winter Festival', summary: 'See the event details in Events.', date: 'Today', folder: 'System', initiallyUnread: true },
  { id: 'battle-pass-progress', title: 'Battle Pass Progress', summary: 'Visit Battle Pass to see your progress.', date: 'Yesterday', folder: 'Rewards', initiallyUnread: true },
  { id: 'premium-rewards', title: 'Premium Rewards', summary: 'See the benefits listed on the Premium page.', date: 'Nov 24', folder: 'Rewards' },
  { id: 'game-update-092', title: 'Game Update v0.9.2', summary: 'Patch notes and improvements.', date: 'Nov 23', folder: 'System' },
  { id: 'mailbox-guide', title: 'Mailbox Guide', summary: 'Archive a message to tidy your inbox. You can restore it later.', date: 'Nov 22', folder: 'System' },
  { id: 'compensation', title: 'Compensation', summary: 'Thank you for your patience!', date: 'Nov 21', folder: 'System' },
  { id: 'welcome', title: 'Welcome to Caze.exe', summary: 'Browse Casino for games, or open Game Rooms to find a table.', date: 'Nov 20', folder: 'System' },
]

type MessageFlags = { read: boolean; archived: boolean }
export type MailboxState = Record<string, MessageFlags>
const storageKey = 'caze-mailbox-state-v1'

export function getMessageFlags(state: MailboxState, message: Message): MessageFlags {
  return state[message.id] ?? {read: !message.initiallyUnread, archived: false}
}

export function readMailbox(): MailboxState {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    if (!saved || typeof saved !== 'object') return {}
    const data = saved as Record<string, unknown>
    const state: MailboxState = {}
    for (const {id} of mailboxMessages) {
      const flags = data[id] as Partial<MessageFlags> | null | undefined
      if (typeof flags?.read === 'boolean' && typeof flags?.archived === 'boolean') {
        state[id] = { read: flags.read, archived: flags.archived }
      }
    }
    return state
  } catch {
    return {}
  }
}

export function writeMailbox(state: MailboxState) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state))
  } catch {
    // The mailbox remains usable for this visit if browser storage is unavailable.
  }
}

export function messagesInFolder(state: MailboxState, folder: MailboxFolder) {
  return mailboxMessages.filter(message => {
    const {archived} = getMessageFlags(state, message)
    return folder === 'Archive' ? archived : !archived && (folder === 'Inbox' || message.folder === folder)
  })
}
