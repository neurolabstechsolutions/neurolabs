import { useState, useRef } from "react";
import { toast } from "sonner";
import { Camera, Loader2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/hooks/useAuth";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function UserProfileDialog({ children }: { children: React.ReactNode }) {
  const { profile, refreshProfile } = useProfile();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayName = profile?.full_name || user?.email || "Usuario";
  const initial = displayName.charAt(0).toUpperCase();

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      if (!event.target.files || event.target.files.length === 0) {
        return;
      }
      
      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${user?.id}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${user?.id}/${fileName}`;

      setUploading(true);

      // 1. Subir la imagen al bucket 'avatars'
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        throw uploadError;
      }

      // 2. Obtener URL pública
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      // 3. Actualizar la tabla profiles con la nueva URL
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('user_id', user?.id);

      if (updateError) {
        throw updateError;
      }

      toast.success("Foto de perfil actualizada exitosamente");
      await refreshProfile();
      
    } catch (error: any) {
      console.error('Error uploading avatar:', error);
      toast.error(error.message || "No se pudo actualizar la foto de perfil");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Mi Perfil</DialogTitle>
          <DialogDescription>
            Actualiza tu foto de perfil e información básica.
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col items-center justify-center py-6 space-y-4">
          <div className="relative group">
            <Avatar className="h-28 w-28 ring-4 ring-slate-100 shadow-sm transition-all group-hover:opacity-75">
              <AvatarImage src={profile?.avatar_url || ""} alt={displayName} className="object-cover" />
              <AvatarFallback className="text-3xl font-bold bg-slate-200 text-slate-700">
                {initial}
              </AvatarFallback>
            </Avatar>
            
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity rounded-full disabled:cursor-not-allowed"
            >
              {uploading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                <>
                  <Camera className="h-6 w-6 mb-1" />
                  <span className="text-xs font-medium">Cambiar</span>
                </>
              )}
            </button>
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/png, image/jpeg, image/webp" 
              className="hidden" 
            />
          </div>

          <div className="w-full space-y-4 mt-4">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-slate-500">Nombre Completo</Label>
              <Input id="name" value={profile?.full_name || ""} disabled className="bg-slate-50 font-medium" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-slate-500">Correo Electrónico</Label>
              <Input id="email" value={user?.email || ""} disabled className="bg-slate-50" />
            </div>
          </div>
        </div>
        
      </DialogContent>
    </Dialog>
  );
}
