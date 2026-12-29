import { useState } from 'react'
import { type Table } from '@tanstack/react-table'
import { Trash2, UserX, UserCheck, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { BulkActionsToolbar } from '@/components/bulk-actions-toolbar'
import { type User } from '../../features/users/data/schema'
import { UsersMultiDeleteDialog } from './UsersMultiDeleteDialog'
import { useTranslation } from '@/hooks/useTranslation'
import { useIsShopOwner } from '@/hooks/useShopPermissions'
import { useUpdateEmployee } from '@/hooks/useUser'
import { useShopStore } from '@/stores/shopStore'
import { useUserStore } from '@/stores/userStore'
import type { UserListItem } from '@/interface/userInterface'

type DataTableBulkActionsProps<TData> = {
  table: Table<TData>
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export function DataTableBulkActions<TData>({
  table,
}: DataTableBulkActionsProps<TData>) {
  const { t } = useTranslation('users')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const isShopOwner = useIsShopOwner()
  const shopId = useShopStore((s) => s.currentShopId)
  const currentUserId = useUserStore((s) => s.user?.id)
  const { mutateAsync: updateEmployee } = useUpdateEmployee()
  const selectedRows = table.getFilteredSelectedRowModel().rows

  const handleBulkStatusChange = (status: 'active' | 'inactive') => {
    if (!shopId) return
    const isActive = status === 'active'
    // Skip yourself (the owner) — the API rejects changes to the owner account
    const users = selectedRows
      .map((row) => row.original as UserListItem)
      .filter((u) => u.id !== currentUserId && !!u.isActive !== isActive)

    const run = Promise.allSettled(
      users.map((u) => updateEmployee({ userId: u.id, shopId, isActive }))
    ).then((results) => {
      table.resetRowSelection()
      const done = results.filter((r) => r.status === 'fulfilled').length
      if (users.length > 0 && done === 0) throw new Error()
      return done
    })

    toast.promise(run, {
      loading: isActive ? t('bulkActions.activating') : t('bulkActions.deactivating'),
      success: (count) =>
        isActive ? t('bulkActions.activated', { count }) : t('bulkActions.deactivated', { count }),
      error: isActive ? t('bulkActions.activatingError') : t('bulkActions.deactivatingError'),
    })
  }

  const handleBulkInvite = () => {
    const selectedUsers = selectedRows.map((row) => row.original as User)
    toast.promise(sleep(2000), {
      loading: t('bulkActions.inviting'),
      success: () => {
        table.resetRowSelection()
        return t('bulkActions.invited', { count: selectedUsers.length })
      },
      error: t('bulkActions.invitingError'),
    })
    table.resetRowSelection()
  }

  return (
    <>
      <BulkActionsToolbar table={table} entityName='user'>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant='outline'
              size='icon'
              onClick={handleBulkInvite}
              className='size-8'
              aria-label={t('bulkActions.inviteSelected')}
              title={t('bulkActions.inviteSelected')}
            >
              <Mail />
              <span className='sr-only'>{t('bulkActions.inviteSelected')}</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{t('bulkActions.inviteSelected')}</p>
          </TooltipContent>
        </Tooltip>

        {isShopOwner && (
          <>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant='outline'
              size='icon'
              onClick={() => handleBulkStatusChange('active')}
              className='size-8'
              aria-label={t('bulkActions.activateSelected')}
              title={t('bulkActions.activateSelected')}
            >
              <UserCheck />
              <span className='sr-only'>{t('bulkActions.activateSelected')}</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{t('bulkActions.activateSelected')}</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant='outline'
              size='icon'
              onClick={() => handleBulkStatusChange('inactive')}
              className='size-8'
              aria-label={t('bulkActions.deactivateSelected')}
              title={t('bulkActions.deactivateSelected')}
            >
              <UserX />
              <span className='sr-only'>{t('bulkActions.deactivateSelected')}</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{t('bulkActions.deactivateSelected')}</p>
          </TooltipContent>
        </Tooltip>
          </>
        )}

        {isShopOwner && (
          <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant='destructive'
              size='icon'
              onClick={() => setShowDeleteConfirm(true)}
              className='size-8'
              aria-label={t('bulkActions.deleteSelected')}
              title={t('bulkActions.deleteSelected')}
            >
              <Trash2 />
              <span className='sr-only'>{t('bulkActions.deleteSelected')}</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{t('bulkActions.deleteSelected')}</p>
          </TooltipContent>
        </Tooltip>
        )}
      </BulkActionsToolbar>

      {isShopOwner && (
        <UsersMultiDeleteDialog
          table={table}
          open={showDeleteConfirm}
          onOpenChange={setShowDeleteConfirm}
        />
      )}
    </>
  )
}
