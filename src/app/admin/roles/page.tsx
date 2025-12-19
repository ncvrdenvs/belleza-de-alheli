'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { useFirestore, FirestorePermissionError, useUser } from '@/firebase';
import { collection, query, orderBy, doc, setDoc, deleteDoc, getDocs } from 'firebase/firestore';
import { useNotification } from '@/context/notification-context';
import { errorEmitter } from '@/firebase/error-emitter';
import type { Client } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useDebounce } from 'use-debounce';
import { AdminBreadcrumb } from '@/components/common/admin-breadcrumb';

const SUPER_ADMIN_EMAIL = 'soportebellezaalheli@gmail.com';

export default function RolesPage() {
  const firestore = useFirestore();
  const { user: authUser, isUserLoading: isAuthLoading } = useUser();
  const { showNotification } = useNotification();

  const [usersData, setUsersData] = useState<Client[]>([]);
  const [adminRolesData, setAdminRolesData] = useState<{ id: string }[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isLoadingAdmins, setIsLoadingAdmins] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery] = useDebounce(searchQuery, 300);

  const isLoading = isAuthLoading || isLoadingUsers || isLoadingAdmins;

  useEffect(() => {
    if (!firestore || !authUser) return;

    const fetchData = async () => {
      setIsLoadingUsers(true);
      setIsLoadingAdmins(true);
      
      const usersQuery = query(collection(firestore, 'users'), orderBy('name', 'asc'));
      const adminRolesQuery = collection(firestore, 'roles_admin');

      try {
        const [usersSnap, adminRolesSnap] = await Promise.all([
          getDocs(usersQuery).catch(err => {
              errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'users', operation: 'list' }));
              throw err;
          }),
          getDocs(adminRolesQuery).catch(err => {
              errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'roles_admin', operation: 'list' }));
              throw err;
          })
        ]);

        const users = usersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client));
        setUsersData(users);

        const admins = adminRolesSnap.docs.map(doc => ({ id: doc.id }));
        setAdminRolesData(admins);

      } catch(error) {
         console.error("Error fetching roles data:", error);
      } finally {
        setIsLoadingUsers(false);
        setIsLoadingAdmins(false);
      }
    };
    fetchData();
  }, [firestore, authUser]);


  const adminIds = useMemo(() => new Set(adminRolesData?.map(admin => admin.id) || []), [adminRolesData]);

  const filteredUsers = useMemo(() => {
    if (!usersData) return [];
    return usersData.filter(user =>
      user.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
    );
  }, [usersData, debouncedSearchQuery]);

  const handleRoleChange = useCallback(async (user: Client, isNowAdmin: boolean) => {
    if (!firestore) return;

    if (user.email === SUPER_ADMIN_EMAIL) {
        showNotification({
            type: 'error',
            title: 'Acción no permitida',
            message: 'No se pueden modificar los permisos del superadministrador.',
        });
        return;
    }
    
    const adminRoleRef = doc(firestore, 'roles_admin', user.id);

    const optimisticUpdate = () => {
        setAdminRolesData(prevAdmins => {
            if (isNowAdmin) {
                return [...(prevAdmins || []), { id: user.id }];
            } else {
                return (prevAdmins || []).filter(admin => admin.id !== user.id);
            }
        });
    };
    optimisticUpdate();

    try {
        if (isNowAdmin) {
            await setDoc(adminRoleRef, { email: user.email, name: user.name });
        } else {
            await deleteDoc(adminRoleRef);
        }
        showNotification({
            type: 'success',
            title: 'Rol Actualizado',
            message: `${user.name} ahora es ${isNowAdmin ? 'Administrador' : 'Cliente'}.`,
        });
    } catch (error) {
        // Revert optimistic update on failure
        setAdminRolesData(adminRolesData);
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: adminRoleRef.path,
            operation: isNowAdmin ? 'create' : 'delete',
            requestResourceData: isNowAdmin ? { email: user.email, name: user.name } : undefined,
        }));
    }
  }, [firestore, showNotification, adminRolesData]);

  return (
    <div className="space-y-6">
      <AdminBreadcrumb items={[{ label: 'Roles y Permisos' }]} />
      
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Roles y Permisos</h1>
          <p className="text-muted-foreground">Gestiona los roles de usuario y sus permisos.</p>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Listado de Usuarios</CardTitle>
          <CardDescription>Activa o desactiva los permisos de administrador para cada usuario.</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="flex items-center justify-between mb-4">
                <div className="relative flex-1 md:grow-0">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        type="search"
                        placeholder="Buscar por nombre o email..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full rounded-lg bg-background pl-8 md:w-[200px] lg:w-[336px]"
                    />
                </div>
            </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuario</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead className="text-right">Administrador</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div className="space-y-1">
                          <Skeleton className="h-4 w-[150px]" />
                          <Skeleton className="h-3 w-[200px]" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-6 w-12 rounded-full ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : (
                filteredUsers.map(user => {
                  const isSuperAdmin = user.email === SUPER_ADMIN_EMAIL;
                  const isRegularAdmin = adminIds.has(user.id);
                  const isAdmin = isSuperAdmin || isRegularAdmin;

                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage src={user.photoURL || ''} alt={user.name} />
                            <AvatarFallback>{user.name?.[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{user.name}</p>
                            <p className="text-sm text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={isAdmin ? "destructive" : "secondary"}>
                          {isSuperAdmin ? 'Super Admin' : isAdmin ? 'Admin' : 'Cliente'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Switch
                          checked={isAdmin}
                          onCheckedChange={(checked) => handleRoleChange(user, checked)}
                          disabled={isSuperAdmin}
                          aria-label={`Asignar rol de administrador a ${user.name}`}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
