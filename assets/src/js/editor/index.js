/**
 * WordPress dependencies
 */
import { __ } from '@wordpress/i18n';
import { registerPlugin } from '@wordpress/plugins';
import { useSelect } from '@wordpress/data';
import {
	store as editorStore,
	PluginSidebar,
	PluginSidebarMoreMenuItem,
} from '@wordpress/editor';
import {
	PanelBody,
	TextControl,
	TextareaControl,
	Notice,
	RangeControl,
	__experimentalNumberControl as NumberControl,
} from '@wordpress/components';
import { useMemo, useState } from '@wordpress/element';
import { Dashicon } from '@wordpress/components';
import apiFetch from '@wordpress/api-fetch';
import { addAction, removeAction } from '@wordpress/hooks';

const EditorSettingsPanel = () => {
	const { postData, currentPostId } = useSelect( ( select ) => {
		const { getCurrentPost, getCurrentPostId } = select( editorStore );
		return {
			currentPostId: getCurrentPostId(),
			postData: getCurrentPost(),
		};
	}, [] );

	const [ fieldValues, setFieldValues ] = useState( {} );
	const [ saveResult, setSaveResult ] = useState( {
		type: null,
		message: '',
	} );

	const fieldGroups = useMemo(
		() => postData?.scf_field_groups || [],
		[ postData ]
	);

	// Initialize field values from the API data
	useMemo( () => {
		if ( fieldGroups.length > 0 ) {
			const initialValues = {};
			fieldGroups.forEach( ( group ) => {
				group.fields?.forEach( ( field ) => {
					initialValues[ field.name ] = field.value || '';
				} );
			} );
			setFieldValues( initialValues );
		}
	}, [ fieldGroups ] );

	const handleFieldChange = ( name, value ) => {
		setFieldValues( ( prev ) => ( {
			...prev,
			[ name ]: value,
		} ) );
	};

	// Hook into Gutenberg's save action
	useMemo( () => {
		const actionName = 'scf-save-custom-fields';

		addAction( 'editor.savePost', actionName, async ( post, options ) => {
			if ( options.isAutosave ) return;

			try {
				const changedFields = {};
				fieldGroups.forEach( ( group ) => {
					group.fields?.forEach( ( field ) => {
						if ( fieldValues[ field.name ] !== field.value ) {
							changedFields[ field.name ] =
								fieldValues[ field.name ];
						}
					} );
				} );

				if ( Object.keys( changedFields ).length > 0 ) {
					await apiFetch( {
						path: `/wp/v2/posts/${ currentPostId }`,
						method: 'POST',
						data: {
							acf: changedFields,
						},
					} );

					setSaveResult( {
						type: 'success',
						message: __(
							'Custom fields saved with post.',
							'scf-expanded'
						),
					} );
				}
			} catch ( error ) {
				console.error( 'Error saving custom fields:', error );
				setSaveResult( {
					type: 'error',
					message:
						error.message ||
						__( 'Failed to save custom fields.', 'scf-expanded' ),
				} );
			}
		} );

		return () => removeAction( 'editor.savePost', actionName );
	}, [ fieldValues, currentPostId, fieldGroups ] );

	const renderField = ( field ) => {
		const { type, name, label, description = [], key, prefix } = field;
		const fieldValue = fieldValues[ name ] || '';

		const fieldProps = {
			label,
			help: description,
			value: fieldValue,
			onChange: ( value ) => handleFieldChange( name, value ),
			className: `scf-field scf-field-${ type }`,
			__next40pxDefaultSize: true,
			__nextHasNoMarginBottom: true,
		};

		switch ( type ) {
			case 'textarea':
				return (
					<TextareaControl
						key={ name }
						{ ...fieldProps }
						rows={ 4 }
					/>
				);
			case 'number':
				return <NumberControl key={ name } { ...fieldProps } />;
			case 'range':
				return (
					<RangeControl
						key={ name }
						initialPosition={ Number( fieldValue ) || 50 }
						max={ 100 }
						min={ 0 }
						value={ Number( fieldValue ) }
						onChange={ ( value ) =>
							handleFieldChange( name, value )
						}
						{ ...fieldProps }
					/>
				);
			case 'email':
				return (
					<TextControl key={ name } type="email" { ...fieldProps } />
				);
			case 'url':
				return (
					<TextControl key={ name } type="url" { ...fieldProps } />
				);
			case 'password':
				return (
					<TextControl
						key={ name }
						type="password"
						{ ...fieldProps }
					/>
				);

			default:
				return <TextControl key={ name } { ...fieldProps } />;
		}
	};

	return (
		<>
			<PluginSidebarMoreMenuItem target="editor-settings-sidebar">
				{ __( 'Custom Fields & Template', 'scf-expanded' ) }
			</PluginSidebarMoreMenuItem>

			<PluginSidebar
				name="editor-settings-sidebar"
				title={ __( 'Custom Fields & Template', 'scf-expanded' ) }
			>
				{ saveResult.type && (
					<Notice
						status={ saveResult.type }
						isDismissible={ true }
						onRemove={ () =>
							setSaveResult( { type: null, message: '' } )
						}
					>
						{ saveResult.message }
					</Notice>
				) }

				{ fieldGroups.length > 0 ? (
					fieldGroups.map( ( group, groupIndex ) => (
						<PanelBody
							key={ `group-${ group.id || groupIndex }` }
							title={ group.title }
							initialOpen={ groupIndex === 0 }
						>
							{ group.fields?.map( ( field ) =>
								renderField( field )
							) }
						</PanelBody>
					) )
				) : (
					<p>
						{ __(
							'No custom fields available for this post type.',
							'scf-expanded'
						) }
					</p>
				) }
			</PluginSidebar>
		</>
	);
};

if ( Boolean( window.acf?.data?.betaFeatures?.editor_sidebar ) ) {
	registerPlugin( 'scf-editor-settings', {
		render: EditorSettingsPanel,
		icon: <Dashicon icon="welcome-widgets-menus" />,
	} );
}
