import { Head } from '@inertiajs/react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { AdminListPage } from '~/components/admin/AdminListPage'
import { MembersActionSurface, type ActionMember } from '~/components/members/MembersActionSurface'
import '~/css/members.css'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'

type TreeNode = ActionMember & {
  roleName: string | null
  childCount: number
}

function TreeBranch({
  node,
  depth,
  renderActions,
}: {
  node: TreeNode
  depth: number
  renderActions: (row: ActionMember) => ReactNode
}) {
  const [expanded, setExpanded] = useState(depth === 0)
  const [children, setChildren] = useState<TreeNode[]>([])
  const [loaded, setLoaded] = useState(false)

  const loadChildren = useCallback(async () => {
    const response = await fetch(`/members/tree/${node.id}/children.json`, {
      headers: { Accept: 'application/json' },
    })
    const payload = (await response.json()) as { data?: TreeNode[] }
    setChildren(payload.data ?? [])
    setLoaded(true)
  }, [node.id])

  useEffect(() => {
    if (expanded && !loaded && node.childCount > 0) {
      void loadChildren()
    }
  }, [expanded, loaded, loadChildren, node.childCount])

  return (
    <div className="members-tree-browse">
      <div className="members-tree-browse__row">
        {node.childCount > 0 ? (
          <button
            type="button"
            className="members-tree-browse__toggle"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
          >
            {expanded ? '−' : '+'}
          </button>
        ) : (
          <span />
        )}
        <div>
          <div className="members-tree-browse__name">{node.fullName ?? node.email}</div>
          <div className="members-tree-browse__meta">{node.email}</div>
        </div>
        <div className="members-tree-browse__meta">{node.roleName ?? 'Member'}</div>
        <div className="members-tree-browse__meta">{node.childCount} downline</div>
        {renderActions(node)}
      </div>
      {expanded && children.length > 0 ? (
        <div className="members-tree-browse__children">
          {children.map((child) => (
            <TreeBranch key={child.id} node={child} depth={depth + 1} renderActions={renderActions} />
          ))}
        </div>
      ) : null}
    </div>
  )
}

export default function MembersTree({
  startsEmpty,
  root,
  actorId,
  membersReadOnly,
  showWalletColumn,
  showDownlineSummaryAction,
}: {
  startsEmpty: boolean
  actorId: number
  membersReadOnly: boolean
  showWalletColumn: boolean
  showDownlineSummaryAction: boolean
  root: TreeNode | null
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<TreeNode[]>([])
  const [current, setCurrent] = useState<TreeNode | null>(root)

  const search = async () => {
    if (query.trim().length < 2) {
      setResults([])
      return
    }
    const response = await fetch(`/members/search.json?q=${encodeURIComponent(query)}`, {
      headers: { Accept: 'application/json' },
    })
    setResults((await response.json()) as TreeNode[])
  }

  return (
    <>
      <Head title="Member Tree" />
      <MembersActionSurface
        actorId={actorId}
        membersReadOnly={membersReadOnly}
        showWallet={showWalletColumn}
        showDownlineSummary={showDownlineSummaryAction}
      >
        {({ renderActions }) => (
          <div className="members-page members-page--tree">
            <AdminListPage
              breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Member Tree' }]}
              title="Member Tree"
            >
              <div className="profile-card">
                <div className="profile-form">
                  <label className="profile-form__label" htmlFor="member-tree-search">
                    Search members
                  </label>
                  <input
                    id="member-tree-search"
                    className="profile-form__input"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                  <button type="button" className="dash-btn dash-btn--primary" onClick={() => void search()}>
                    Search
                  </button>
                </div>
              </div>
              {startsEmpty && !current ? (
                <p className="travel-note">Search to open a member in the tree.</p>
              ) : null}
              {results.length > 0 ? (
                <div className="members-tree-browse">
                  {results.map((row) => (
                    <div key={row.id} className="members-tree-browse__row">
                      <button
                        type="button"
                        className="dash-btn dash-btn--secondary"
                        onClick={() => {
                          setCurrent(row)
                          setResults([])
                        }}
                      >
                        {row.fullName ?? row.email}
                      </button>
                      <div className="members-tree-browse__meta">{row.roleName ?? 'Member'}</div>
                      {renderActions(row)}
                    </div>
                  ))}
                </div>
              ) : current ? (
                <TreeBranch node={current} depth={0} renderActions={renderActions} />
              ) : null}
            </AdminListPage>
          </div>
        )}
      </MembersActionSurface>
    </>
  )
}
