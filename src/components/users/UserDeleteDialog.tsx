'use client'

import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import type { AxiosError } from 'axios'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ConfirmDialog } from '@/components/confirm-dialog'
import type { UserListItem } from '@/interface/userInterface'
import { useTranslation } from '@/hooks/useTranslation'
import { useDeleteEmployee } from '@/hooks/useUser'
import { useShopStore } from '@/stores/shopStore'

type UserDeleteDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    currentRow: UserListItem
}

export function UsersDeleteDialog({
    open,
    onOpenChange,
    currentRow,
}: UserDeleteDialogProps) {
    const { t } = useTranslation('users')
    const [value, setValue] = useState('')
    const shopId = useShopStore((s) => s.currentShopId)
    const deleteMutation = useDeleteEmployee()

    const handleDelete = () => {
        if (value.trim() !== currentRow.name || !shopId) return

        deleteMutation.mutate(
            { userId: currentRow.id, shopId },
            {
                onSuccess: () => {
                    onOpenChange(false)
                    setValue('')
                    toast.success(`${t('deleteDialog.successMessage')} ${currentRow.name}`)
                },
                onError: (err) => {
                    const e = err as AxiosError<{ message?: string }>
                    toast.error(e.response?.data?.message || t('multiDelete.error'))
                },
            }
        )
    }

    return (
        <ConfirmDialog
            open={open}
            onOpenChange={onOpenChange}
            handleConfirm={handleDelete}
            disabled={value.trim() !== currentRow.name || deleteMutation.isPending}
            title={
                <span className='text-destructive'>
                    <AlertTriangle
                        className='stroke-destructive me-1 inline-block'
                        size={18}
                    />{' '}
                    {t('deleteDialog.title')}
                </span>
            }
            desc={
                <div className='space-y-4'>
                    <p className='mb-2'>
                        {t('deleteDialog.description', { name: currentRow.name })}
                    </p>

                    <Label className='my-2'>
                        {t('deleteDialog.usernameLabel')}
                        <Input
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            placeholder={t('deleteDialog.usernamePlaceholder')}
                        />
                    </Label>

                    <Alert variant='destructive'>
                        <AlertTitle>{t('deleteDialog.warningTitle')}</AlertTitle>
                        <AlertDescription>
                            {t('deleteDialog.warningDescription')}
                        </AlertDescription>
                    </Alert>
                </div>
            }
            confirmText={t('buttons.delete')}
            destructive
        />
    )
}
