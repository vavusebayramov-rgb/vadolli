import 'package:material_ui/material_ui.dart';
import '../data/api.dart';
import '../data/app_state.dart';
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
      showMessage(context, 'Xoş gəldin, ${_user.text.trim().toLowerCase()}!');
    } on ApiException catch (e) {
      setState(() { _error = e.message; _busy = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Form(
        key: _form,
        child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(VSpace.s5, 0, VSpace.s5, VSpace.s5), children: [
          Text(_register ? 'Hesab yarat' : 'Daxil ol', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: VSpace.s3),
          if (widget.reason != null) ...[InfoNote(widget.reason!), const SizedBox(height: VSpace.s3)],
          SegmentedButton<bool>(
            showSelectedIcon: false,
            segments: const [ButtonSegment(value: false, label: Text('Daxil ol')), ButtonSegment(value: true, label: Text('Yeni hesab'))],
            selected: {_register},
            onSelectionChanged: (s) => setState(() => _register = s.first),
          ),
          const SizedBox(height: VSpace.s4),
          TextFormField(
            controller: _user,
            autofillHints: const [AutofillHints.username],
            textInputAction: TextInputAction.next,
            maxLength: 24,
            decoration: const InputDecoration(labelText: 'Hesab adı', helperText: '3–24 simvol: hərf, rəqəm, alt xətt', counterText: ''),
            validator: (v) => RegExp(r'^[a-zA-Z0-9_]{3,24}$').hasMatch(v ?? '') ? null : '3–24 simvolluq hesab adı yaz.',
          ),
          const SizedBox(height: VSpace.s3),
          TextFormField(
            controller: _pass,
            obscureText: _obscure,
            autofillHints: [_register ? AutofillHints.newPassword : AutofillHints.password],
            onFieldSubmitted: (_) => _submit(),
            decoration: InputDecoration(
              labelText: 'Şifrə',
              helperText: 'Ən azı 12 simvol. Başqa xidmətlərdəki şifrəni istifadə etmə.',
              suffixIcon: IconButton(
                tooltip: _obscure ? 'Şifrəni göstər' : 'Şifrəni gizlət',
                onPressed: () => setState(() => _obscure = !_obscure),
                icon: Icon(_obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined),
              ),
            ),
            validator: (v) => (v ?? '').length >= 12 ? null : 'Şifrə ən azı 12 simvol olmalıdır.',
          ),
          if (_error != null) ...[const SizedBox(height: VSpace.s3), InfoNote(_error!, error: true, icon: Icons.error_outline)],
          const SizedBox(height: VSpace.s4),
          FilledButton(onPressed: _busy ? null : _submit, child: Text(_register ? 'Hesab yarat' : 'Daxil ol')),
          const SizedBox(height: VSpace.s3),
          const InfoNote('Google və Apple ilə giriş növbəti mərhələdə əlavə olunacaq.', icon: Icons.verified_user_outlined),
        ]),
      ),
    );
  }
}
