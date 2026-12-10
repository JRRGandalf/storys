export type Profile = {
  id: string;
  username: string;
  avatar_path: string | null;
  is_admin: boolean;
  created_at: string;
};

export type Post = {
  id: string;
  user_id: string;
  kind: "post" | "story";
  image_path: string;
  thumb_path: string;
  caption: string | null;
  location: string | null;
  taken_at: string | null;
  created_at: string;
  expires_at: string | null;
  profiles?: Pick<Profile, "id" | "username" | "avatar_path"> | null;
};

export type StoryGroup = {
  profile: Pick<Profile, "id" | "username" | "avatar_path">;
  stories: Post[];
};

export const POST_SELECT = "*, profiles(id, username, avatar_path)";
