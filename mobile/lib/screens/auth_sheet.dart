import 'package:material_ui/material_ui.dart';
import '../data/api.dart';
import '../data/app_state.dart';
import '../l10n/l10n.dart';
import '../data/social_sign_in.dart';
import '../theme/tokens.dart';
import '../widgets/common.dart';

/// Daxil olmayıbsa giriş panelini açır; nəticədə istifadəçi daxil olubsa true qaytarır.
Future<bool> requireAuth(BuildContext context, String reason) async {
  final app = AppScope.read(context);
  if (app.user != null) return true;
  await showAuthSheet(context, reason: reason);
  return app.user != null;
}

Future<void> showAuthSheet(BuildContext context, {String? reason}) => showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(ctx).bottom),
        child: AuthSheet(reason: reason),
      ),
    );

class AuthSheet extends StatefulWidget {
  const AuthSheet({super.key, this.reason});
  final String? reason;
  @override
  State<AuthSheet> createState() => _AuthSheetState();
}

class _AuthSheetState extends State<AuthSheet> {
  bool _register = false;
  bool _obscure = true;
  bool _busy = false;
  String? _error;
  final _user = TextEditingController();
  final _pass = TextEditingController();
  final _form = GlobalKey<FormState>();

  @override
  void dispose() {
    _user.dispose();
    _pass.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_form.currentState!.validate()) return;
    setState(() { _busy = true; _error = null; });
    try {
      await AppScope.read(context).signIn(register: _register, username: _user.text.trim(), password: _pass.text);
      if (!mounted) return;
      Navigator.pop(context);
      showMessage(context, tr('Xoş gəldin, {u}!', {'u': _user.text.trim().toLowerCase()}));
    } on ApiException catch (e) {
      setState(() { _error = e.message; _busy = false; });
    }
  }

  Future<void> _social(String provider) async {
    final app = AppScope.read(context);
    setState(() { _busy = true; _error = null; });
    try {
      final token = provider == 'google'
          ? await SocialSignIn.googleIdToken(app.meta?.googleClientId)
          : await SocialSignIn.appleIdToken();
      if (token == null) {
        if (mounted) setState(() => _busy = false);
        return;
      }
      await app.signInSocial(provider, token);
      if (!mounted) return;
      Navigator.pop(context);
      showMessage(context, tr('Xoş gəldin, {u}!', {'u': app.user?.username ?? ''}));
    } on SocialSignInException catch (e) {
      if (mounted) setState(() { _error = e.message; _busy = false; });
    } on ApiException catch (e) {
      if (mounted) setState(() { _error = e.message; _busy = false; });
    } catch (_) {
      if (mounted) setState(() { _error = tr('Giriş alınmadı. Yenidən cəhd et.'); _busy = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return SafeArea(
      child: Form(
        key: _form,
        child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(VSpace.s5, 0, VSpace.s5, VSpace.s5), children: [
          Text(_register ? tr('Hesab yarat') : tr('Daxil ol'), style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: VSpace.s3),
          if (widget.reason != null) ...[InfoNote(widget.reason!), const SizedBox(height: VSpace.s3)],
          if (SocialSignIn.googleSupported)
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(52)),
              onPressed: _busy ? null : () => _social('google'),
              icon: const _GoogleG(),
              label: Text(tr('Google ilə davam et')),
            ),
          if (SocialSignIn.appleSupported) ...[
            const SizedBox(height: VSpace.s2),
            FilledButton.icon(
              style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52), backgroundColor: Colors.black, foregroundColor: Colors.white),
              onPressed: _busy ? null : () => _social('apple'),
              icon: const Icon(Icons.apple, size: 22),
              label: Text(tr('Apple ilə davam et')),
            ),
          ],
          if (SocialSignIn.googleSupported || SocialSignIn.appleSupported) ...[
            const SizedBox(height: VSpace.s4),
            Row(children: [
              Expanded(child: Divider(color: scheme.outlineVariant)),
              Padding(padding: const EdgeInsets.symmetric(horizontal: VSpace.s3),
                  child: Text(tr('və ya hesab adı ilə'), style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13))),
              Expanded(child: Divider(color: scheme.outlineVariant)),
            ]),
            SizedBox(height: VSpace.s4),
          ],
          SegmentedButton<bool>(
            showSelectedIcon: false,
            segments: [ButtonSegment(value: false, label: Text(tr('Daxil ol'))), ButtonSegment(value: true, label: Text(tr('Yeni hesab')))],
            selected: {_register},
            onSelectionChanged: (s) => setState(() => _register = s.first),
          ),
          const SizedBox(height: VSpace.s4),
          TextFormField(
            controller: _user,
            autofillHints: const [AutofillHints.username],
            textInputAction: TextInputAction.next,
            maxLength: 24,
            decoration: InputDecoration(labelText: tr('Hesab adı'), helperText: tr('3–24 simvol: hərf, rəqəm, alt xətt'), counterText: ''),
            validator: (v) => RegExp(r'^[a-zA-Z0-9_]{3,24}$').hasMatch(v ?? '') ? null : tr('3–24 simvolluq hesab adı yaz.'),
          ),
          const SizedBox(height: VSpace.s3),
          TextFormField(
            controller: _pass,
            obscureText: _obscure,
            autofillHints: [_register ? AutofillHints.newPassword : AutofillHints.password],
            onFieldSubmitted: (_) => _submit(),
            decoration: InputDecoration(
              labelText: tr('Şifrə'),
              helperText: tr('Ən azı 12 simvol. Başqa xidmətlərdəki şifrəni istifadə etmə.'),
              suffixIcon: IconButton(
                tooltip: _obscure ? tr('Şifrəni göstər') : tr('Şifrəni gizlət'),
                onPressed: () => setState(() => _obscure = !_obscure),
                icon: Icon(_obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined),
              ),
            ),
            validator: (v) => (v ?? '').length >= 12 ? null : tr('Şifrə ən azı 12 simvol olmalıdır.'),
          ),
          if (_error != null) ...[const SizedBox(height: VSpace.s3), InfoNote(_error!, error: true, icon: Icons.error_outline)],
          const SizedBox(height: VSpace.s4),
          FilledButton(onPressed: _busy ? null : _submit, child: Text(_register ? tr('Hesab yarat') : tr('Daxil ol'))),
          const SizedBox(height: VSpace.s3),
          InfoNote(tr('Google/Apple ilə girişdə şifrən bizə gəlmir: server yalnız provayderin təsdiqlədiyi hesab identifikatorunu yoxlayır.'),
              icon: Icons.verified_user_outlined),
        ]),
      ),
    );
  }
}

/// Google "G" işarəsi (şəkil faylı olmadan).
class _GoogleG extends StatelessWidget {
  const _GoogleG();
  @override
  Widget build(BuildContext context) => const Text('G',
      style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: Color(0xFF4285F4), height: 1));
}
